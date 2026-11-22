// WebSocket.
//
// Underneath is NSURLSessionWebSocketTask; on top is the Web's WebSocket. The same split as fetch:
// we do not expose NSURLSession, only fetch.
//
// Two differences to absorb:
//   pull vs push    native is receiveMessageWithCompletionHandler:, which must be
//                   renewed after each message; the Web pushes through onmessage.
//                   We loop ourselves here
//   more than Web   headers (the browser constructor cannot set them) and ping
//                   (protocol-level: RFC 6455 requires the peer to answer with a Pong,
//                   no server application cooperation needed). Capabilities iOS has are
//                   offered rather than copying the Web's limits
//
// This file **does not know NacreRuntime**: events go out through the emit block plugged in at
// startup, the same approach as NacreFileSystem.mm's done block.
#import "NacreBridge.h"
#import <objc/runtime.h>

// Per-task state. **readyState cannot be replaced by NSURLSessionTask.state**: that one is running
// / suspended / canceling / completed, which is not the same thing as WebSocket's connecting / open
// / closing / closed.
@interface NacreWebSocketState : NSObject
@property(nonatomic) NSInteger readyState;   // 0 connecting / 1 open / 2 closing / 3 closed
@property(nonatomic, copy) NSString* url;
@property(nonatomic, copy) NSString* protocol;
@end

@implementation NacreWebSocketState
@end

@interface NacreWebSocketDelegate : NSObject <NSURLSessionWebSocketDelegate>
@end

static const void* kNacreWebSocketStateKey = &kNacreWebSocketStateKey;
static NacreWebSocketEmit g_webSocketEmit = nil;

static NacreWebSocketState* NacreWebSocketStateOf(NSURLSessionTask* task) {
  return objc_getAssociatedObject(task, kNacreWebSocketStateKey);
}

static NSURLSession* NacreWebSocketSession(void) {
  static NSURLSession* session;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    // The delegate queue is a serial queue created by the system: this only forwards, with no heavy
    // work
    session = [NSURLSession sessionWithConfiguration:
                   NSURLSessionConfiguration.defaultSessionConfiguration
                                            delegate:[NacreWebSocketDelegate new]
                                       delegateQueue:nil];
  });
  return session;
}

// eventClass: which JS class the event object is built with (the Web-standard MessageEvent,
// CloseEvent, ErrorEvent)
static void NacreWebSocketEmitEvent(NSURLSessionWebSocketTask* task, NSString* type,
                                    id payload, NacreBlob* blob,
                                    const char* eventClass = nullptr) {
  if (g_webSocketEmit == nil) return;
  NSString* json =
      payload == nil ? nil : @(nacre_bridge::EncodeJSON(payload).c_str());
  g_webSocketEmit(task, type, json, blob, eventClass);
}

// After each message, renew the receive. On error, stop: didCompleteWithError will send close at
// that point
static void NacreWebSocketReceiveNext(NSURLSessionWebSocketTask* task) {
  __weak NSURLSessionWebSocketTask* weakTask = task;
  [task receiveMessageWithCompletionHandler:^(NSURLSessionWebSocketMessage* message,
                                              NSError* error) {
    NSURLSessionWebSocketTask* strongTask = weakTask;
    if (strongTask == nil || error != nil) return;
    if (message.type == NSURLSessionWebSocketMessageTypeString) {
      NacreWebSocketEmitEvent(strongTask, @"message", message.string ?: @"", nil, "MessageEvent");
    } else if (message.data != nil) {
      // Binary becomes a Blob and the bytes never enter the V8 heap, the same path as fetch's
      // blob()
      NacreBlob* blob = [NacreBlob new];
      blob.data = message.data;
      blob.type = @"";
      NacreWebSocketEmitEvent(strongTask, @"message", nil, blob, "MessageEvent");
    }
    NacreWebSocketReceiveNext(strongTask);
  }];
}

@implementation NacreWebSocketDelegate

- (void)URLSession:(NSURLSession*)session
          webSocketTask:(NSURLSessionWebSocketTask*)task
    didOpenWithProtocol:(NSString*)protocol {
  NacreWebSocketState* state = NacreWebSocketStateOf(task);
  state.readyState = 1;
  state.protocol = protocol ?: @"";
  NacreWebSocketEmitEvent(task, @"open", nil, nil);
  NacreWebSocketReceiveNext(task);
}

- (void)URLSession:(NSURLSession*)session
       webSocketTask:(NSURLSessionWebSocketTask*)task
    didCloseWithCode:(NSURLSessionWebSocketCloseCode)code
              reason:(NSData*)reason {
  NacreWebSocketState* state = NacreWebSocketStateOf(task);
  state.readyState = 3;
  NSString* text =
      reason.length ? ([[NSString alloc] initWithData:reason
                                             encoding:NSUTF8StringEncoding] ?: @"") : @"";
  NacreWebSocketEmitEvent(
      task, @"close",
      @{@"code" : @((NSInteger)code), @"reason" : text, @"wasClean" : @YES}, nil, "CloseEvent");
}

// Handshake failures and dropped connections both come here, and in those cases didCloseWithCode is
// **not** called
- (void)URLSession:(NSURLSession*)session
                    task:(NSURLSessionTask*)task
    didCompleteWithError:(NSError*)error {
  if (![task isKindOfClass:NSURLSessionWebSocketTask.class]) return;
  NSURLSessionWebSocketTask* ws = (NSURLSessionWebSocketTask*)task;
  NacreWebSocketState* state = NacreWebSocketStateOf(ws);
  if (state == nil || state.readyState == 3) return;   // already handled by didCloseWithCode
  state.readyState = 3;
  if (error != nil) {
    NacreWebSocketEmitEvent(ws, @"error",
                            error.localizedDescription ?: @"websocket failed", nil, "ErrorEvent");
  }
  // 1006 is "abnormal closure": RFC 6455 says it may only be generated by the
  // endpoint itself and never appears on the wire
  NacreWebSocketEmitEvent(
      ws, @"close", @{@"code" : @1006, @"reason" : @"", @"wasClean" : @NO}, nil, "CloseEvent");
}

@end

namespace nacre_bridge {

void WebSocketSetEmitter(NacreWebSocketEmit emit) { g_webSocketEmit = [emit copy]; }

// new WebSocket(url, { protocols, headers })
//
// Uses webSocketTaskWithRequest: rather than withURL:protocols:, because **only it can carry
// headers**. The browser constructor cannot set headers, which is a historical limit of the Web,
// not of the protocol; in real apps Authorization is a must.
nacre::NativeObjectRef WebSocketConstruct(id urlValue, id options) {
  NSString* text = [urlValue isKindOfClass:NSString.class] ? urlValue : nil;
  NSURL* url = text.length ? [NSURL URLWithString:text] : nil;
  if (url == nil) return {};

  NSMutableURLRequest* request = [NSMutableURLRequest requestWithURL:url];
  NSDictionary* opts = [options isKindOfClass:NSDictionary.class] ? options : @{};
  id headers = opts[@"headers"];
  if ([headers isKindOfClass:NSDictionary.class]) {
    for (id key in (NSDictionary*)headers) {
      id value = ((NSDictionary*)headers)[key];
      if ([key isKindOfClass:NSString.class] && [value isKindOfClass:NSString.class]) {
        [request setValue:value forHTTPHeaderField:key];
      }
    }
  }
  id protocols = opts[@"protocols"];
  if ([protocols isKindOfClass:NSArray.class] && ((NSArray*)protocols).count > 0) {
    // Native has no entry point taking both a request and protocols, so this header is written
    // ourselves
    [request setValue:[(NSArray*)protocols componentsJoinedByString:@", "]
        forHTTPHeaderField:@"Sec-WebSocket-Protocol"];
  }

  NSURLSessionWebSocketTask* task =
      [NacreWebSocketSession() webSocketTaskWithRequest:request];
  NacreWebSocketState* state = [NacreWebSocketState new];
  state.readyState = 0;
  state.url = url.absoluteString;
  state.protocol = @"";
  objc_setAssociatedObject(task, kNacreWebSocketStateKey, state,
                           OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  [task resume];
  return {NacreKeep(task), "WebSocket"};
}

id ReadWebSocketProperty(id object, NSString* key) {
  if (![object isKindOfClass:NSURLSessionWebSocketTask.class]) return nil;
  NSURLSessionWebSocketTask* task = (NSURLSessionWebSocketTask*)object;
  NacreWebSocketState* state = NacreWebSocketStateOf(task);
  if ([key isEqualToString:@"readyState"]) return @(state.readyState);
  if ([key isEqualToString:@"url"]) return state.url ?: @"";
  if ([key isEqualToString:@"protocol"]) return state.protocol ?: @"";
  if ([key isEqualToString:@"maximumMessageSize"]) return @(task.maximumMessageSize);
  return nil;
}

BOOL WriteWebSocketProperty(id object, NSString* key, id value, std::string* error) {
  if (![object isKindOfClass:NSURLSessionWebSocketTask.class]) return NO;
  if ([key isEqualToString:@"maximumMessageSize"]) {
    ((NSURLSessionWebSocketTask*)object).maximumMessageSize = NACRE_INT(value, key);
    return YES;
  }
  return NO;
}

bool WebSocketCallMethod(id object, NSString* sel, const NacreArgs& args,
                         std::string* out, std::string* error) {
  if (![object isKindOfClass:NSURLSessionWebSocketTask.class]) return false;
  if (![sel isEqualToString:@"close"]) return false;
  NSURLSessionWebSocketTask* task = (NSURLSessionWebSocketTask*)object;
  NacreWebSocketState* state = NacreWebSocketStateOf(task);
  if (state.readyState >= 2) {   // already closing/closed: calling again is a no-op, as on the Web
    *out = "null";
    return true;
  }
  // The close code may be omitted (null); if given it must be an integer
  id codeValue = args.value(0);
  NSInteger code = NSURLSessionWebSocketCloseCodeNormalClosure;
  if (codeValue != nil && codeValue != NSNull.null) code = NACRE_INT(codeValue, @"code");
  id reason = args.value(1);
  NSData* reasonData = [reason isKindOfClass:NSString.class]
                           ? [reason dataUsingEncoding:NSUTF8StringEncoding]
                           : nil;
  state.readyState = 2;
  [task cancelWithCloseCode:(NSURLSessionWebSocketCloseCode)code reason:reasonData];
  *out = "null";
  return true;
}

// send and ping both "send something and wait for an echo": a one-off request-response, so on the
// JS side they are Promises
bool WebSocketCallAsync(id object, const std::string& name, const std::string& argsJSON,
                        const std::vector<void*>& argPtrs, NacreAsyncDone done) {
  if (![object isKindOfClass:NSURLSessionWebSocketTask.class]) return false;
  NSURLSessionWebSocketTask* task = (NSURLSessionWebSocketTask*)object;

  void (^settle)(NSError*) = ^(NSError* error) {
    NacreAsyncResult* r = [NacreAsyncResult new];
    if (error != nil) {
      r.isError = YES;
      r.errorName = @"NetworkError";
      r.errorMessage = error.localizedDescription ?: @"websocket failed";
      r.errorCode = error.code;
      r.errorDomain = error.domain;
    } else {
      r.boolValue = YES;
    }
    done(r);
  };
  void (^fail)(NSString*) = ^(NSString* message) {
    NacreAsyncResult* r = [NacreAsyncResult new];
    r.isError = YES;
    r.errorName = @"InvalidStateError";
    r.errorMessage = message;
    done(r);
  };

  if (name == "ping") {
    [task sendPingWithPongReceiveHandler:settle];
    return true;
  }
  if (name != "send") return false;

  if (NacreWebSocketStateOf(task).readyState != 1) {
    fail(@"send: the socket is not open");
    return true;
  }
  id blobArg = argPtrs.empty() ? nil : (__bridge id)argPtrs[0];
  id decoded = DecodeJSON(argsJSON);
  NSArray* values = [decoded isKindOfClass:NSArray.class] ? decoded : @[];
  id text = values.count > 0 ? values[0] : nil;

  NSURLSessionWebSocketMessage* message = nil;
  if ([blobArg isKindOfClass:NacreBlob.class]) {
    message = [[NSURLSessionWebSocketMessage alloc]
        initWithData:((NacreBlob*)blobArg).data ?: NSData.data];
  } else if ([text isKindOfClass:NSString.class]) {
    message = [[NSURLSessionWebSocketMessage alloc] initWithString:text];
  } else {
    fail(@"send: expects a string or a Blob");
    return true;
  }
  [task sendMessage:message completionHandler:settle];
  return true;
}

}  // namespace nacre_bridge

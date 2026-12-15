# Keep classes instantiated by reflection via AndroidManifest <meta-data> / <service>
-keep class nacre.push.PushModuleProvider { <init>(...); }
-keep class nacre.push.PushMessagingService { <init>(...); }

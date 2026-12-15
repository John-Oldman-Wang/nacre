# Keep the extension provider class referenced from AndroidManifest metadata.
-keep class nacre.barcode.BarcodeExtensionProvider {
    public <init>();
    public static ** INSTANCE;
}

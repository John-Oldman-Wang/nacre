// Sample: the nullability annotation in android.jar is this class, retained in class files
// (RuntimeInvisible)
package android.annotation;

import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;

@Retention(RetentionPolicy.CLASS)
public @interface Nullable {}

package studio.gitnote.paper;
import android.content.*;import android.database.*;import android.net.*;import android.os.*;import android.provider.OpenableColumns;import java.io.*;
/** Single-purpose, read-only, non-exported content URI for the system installer. */
public final class UpdateFile extends ContentProvider {
 static final String AUTH="studio.gitnote.paper.updatefiles";
 static final String MIME="application/vnd.android.package-archive";
 static File file(Context c){return new File(c.getCacheDir(),"verified-release.apk");}
 static Uri uri(){return Uri.parse("content://"+AUTH+"/official.apk");}
 public boolean onCreate(){return true;}
 private void check(Uri u){if(!uri().equals(u))throw new IllegalArgumentException("Unsupported update URI");}
 public String getType(Uri u){check(u);return MIME;}
 public ParcelFileDescriptor openFile(Uri u,String mode)throws FileNotFoundException{check(u);if(!"r".equals(mode))throw new SecurityException("Read only");return ParcelFileDescriptor.open(file(getContext()),ParcelFileDescriptor.MODE_READ_ONLY);}
 public Cursor query(Uri u,String[] p,String s,String[] args,String sort){check(u);String[] cols=p==null?new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE}:p;MatrixCursor c=new MatrixCursor(cols,1);Object[] row=new Object[cols.length];for(int i=0;i<cols.length;i++){if(OpenableColumns.SIZE.equals(cols[i]))row[i]=file(getContext()).length();else if(OpenableColumns.DISPLAY_NAME.equals(cols[i]))row[i]="xiaogitbook.apk";}c.addRow(row);return c;}
 public Uri insert(Uri a,ContentValues b){throw new UnsupportedOperationException();}
 public int delete(Uri a,String b,String[] c){throw new UnsupportedOperationException();}
 public int update(Uri a,ContentValues b,String c,String[] d){throw new UnsupportedOperationException();}
}

package studio.gitnote.paper;
import android.app.*;import android.content.*;import android.content.pm.*;import android.net.Uri;import android.os.*;import android.provider.Settings;import android.widget.Toast;
import org.json.*;import javax.net.ssl.HttpsURLConnection;import java.io.*;import java.net.*;import java.security.MessageDigest;import java.util.concurrent.*;
public final class ReleaseUpdater {
 final MainActivity a; final SharedPreferences p; final ExecutorService net=Executors.newSingleThreadExecutor(); final Handler ui=new Handler(Looper.getMainLooper());
 private boolean busy,finished,waitingForSetting,manualWanted; private Update staged; private AlertDialog progress;
 static final long PERIOD=12*60*60*1000L, FAIL_WAIT=30*60*1000L;
 ReleaseUpdater(MainActivity a){this.a=a;this.autoCheck=()->{if(usable()&&this.a.hasWindowFocus())check(false);}; p=a.getSharedPreferences("release-update-v1",0);}
 static class Update{final String name,url,sha,notes;final long code,size;
 Update(JSONObject j)throws Exception {UpdateRules.require(j.getInt("schema")==1,"不支持的更新清单");name=j.getString("versionName");code=j.getLong("versionCode");url=j.getString("apkUrl");sha=j.getString("sha256");size=j.getLong("sizeBytes");String n=j.optString("notes","");notes=n.substring(0,Math.min(n.length(),1600));UpdateRules.checkMeta(j.getString("packageName"),name,code,sha,size,url);}}
 static HttpsURLConnection open(String address)throws Exception{
  URL u=new URL(address);
  for(int i=0;i<5;i++){UpdateRules.require(UpdateRules.permitted(u),"更新地址超出项目发布范围");HttpsURLConnection c=(HttpsURLConnection)u.openConnection();
   try{c.setInstanceFollowRedirects(false);c.setConnectTimeout(6500);c.setReadTimeout(12500);c.setUseCaches(false);c.setRequestProperty("User-Agent","XiaoGitBook-Release/1.4");c.setRequestProperty("Accept-Encoding","identity");
    int k=c.getResponseCode();if(k==200)return c;if(k!=301&&k!=302&&k!=303&&k!=307&&k!=308)throw new IOException(k==403||k==429?"GitHub 暂时限流":"GitHub 返回 "+k);
    String l=c.getHeaderField("Location");if(l==null)throw new IOException("更新链接缺少地址");u=new URL(u,l);
   }catch(Exception e){c.disconnect();throw e;}c.disconnect();
  }throw new IOException("更新链接重定向过多");
 }
 static Update manifest(String url)throws Exception{HttpsURLConnection c=open(url);try{return new Update(new JSONObject(MainActivity.read(c.getInputStream(),24*1024)));}finally{c.disconnect();}}
 static Update fetch() throws Exception {try{return manifest(UpdateRules.MANIFEST);}catch(IOException e){return manifest(UpdateRules.RAW_MANIFEST);}}
 PackageInfo installed()throws Exception{return a.getPackageManager().getPackageInfo(a.getPackageName(),flags());}
 int flags(){return Build.VERSION.SDK_INT>=28?PackageManager.GET_SIGNING_CERTIFICATES:PackageManager.GET_SIGNATURES;}
 long version(PackageInfo info){return Build.VERSION.SDK_INT>=28?info.getLongVersionCode():info.versionCode;}
 String fingerprint(PackageInfo info)throws Exception{Signature[] sig=Build.VERSION.SDK_INT>=28?(info.signingInfo==null?null:info.signingInfo.getApkContentsSigners()):info.signatures;return sig==null||sig.length!=1?"":UpdateRules.hex(MessageDigest.getInstance("SHA-256").digest(sig[0].toByteArray()));}
 void verify(Update u,File file)throws Exception{PackageInfo old=installed(),apk=a.getPackageManager().getPackageArchiveInfo(file.getAbsolutePath(),flags());if(apk==null)throw new IOException("无法读取安装包签名");UpdateRules.verifyPackage(version(old),u.code,apk.packageName,version(apk),fingerprint(old),fingerprint(apk));}
 boolean usable(){return !finished&&!a.isFinishing()&&!a.isDestroyed();}
 void post(Runnable f){ui.post(()->{if(usable())f.run();});}
 void say(String title,String message){if(usable())new AlertDialog.Builder(a).setTitle(title).setMessage(message).setPositiveButton("知道了",null).show();}
 void onResume(){if(waitingForSetting)return;if(p.getBoolean("auto",true))ui.postDelayed(autoCheck,1000);}
 final Runnable autoCheck;
 void onPause(){ui.removeCallbacks(autoCheck);}
 void destroy(){finished=true;ui.removeCallbacksAndMessages(null);net.shutdownNow();if(progress!=null)progress.dismiss();}
 void settings(){
  if(!usable())return;String here;try{here=installed().versionName;}catch(Exception e){here="—";}
  boolean active=p.getBoolean("auto",true);String url="https://github.com/"+UpdateRules.REPO+"/releases";
  new AlertDialog.Builder(a).setTitle("版本更新 · "+here).setMultiChoiceItems(new String[]{"打开应用时自动检查（每 12 小时最多一次）"},new boolean[]{active},(d,i,on)->p.edit().putBoolean("auto",on).apply()).setPositiveButton("立即检查",(d,w)->check(true)).setNeutralButton("版本记录",(d,w)->{try{a.startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(url)));}catch(Exception e){say("版本记录",url);}}).setNegativeButton("关闭",null).show();
 }
 void check(boolean manual){if(!usable())return;if(busy){if(manual){manualWanted=true;Toast.makeText(a,"正在检查或下载，请稍候",Toast.LENGTH_SHORT).show();}return;}
  long now=System.currentTimeMillis(),last=p.getLong("attempt",0);if(!manual&&last>0&&now>=last&&now-last<(p.getBoolean("lastOK",false)?PERIOD:FAIL_WAIT))return;
  p.edit().putLong("attempt",now).putBoolean("lastOK",false).apply();busy=true;manualWanted=manual;if(manual)Toast.makeText(a,"正在检查 GitHub 正式版…",Toast.LENGTH_SHORT).show();
  net.execute(()->{try{Update u=fetch();long have=version(installed());post(()->{boolean show=manualWanted;busy=false;manualWanted=false;p.edit().putBoolean("lastOK",true).apply();
   if(!UpdateRules.newer(u.code,have)){if(show)say("已是最新正式版","未发现更高版本。");return;}if(!show&&(p.getLong("seen",0)==u.code||!a.hasWindowFocus()))return;
   new AlertDialog.Builder(a).setTitle("小Git书 "+u.name+" 可更新").setMessage(u.notes+"\n\n安装包："+String.format(java.util.Locale.ROOT,"%.1f MB",u.size/1000000d)+"。从项目的公开 GitHub Release 下载，不需要登录。").setPositiveButton("下载安装包",(d,w)->download(u)).setNegativeButton("稍后",(d,w)->p.edit().putLong("seen",u.code).apply()).show();
  });}catch(Exception e){String why=safeError(e);post(()->{boolean show=manualWanted;busy=false;manualWanted=false;if(show)say("暂时无法检查更新",why+"。现有版本仍可正常使用。");});}});
 }
 static String safeError(Exception e){if(e instanceof SocketTimeoutException||e instanceof UnknownHostException)return "GitHub 暂时不可达，请检查网络后重试";String m=e.getMessage();if(m==null||m.length()>100||m.contains("http")||m.contains("/"))return "无法获取或验证正式版本";return m;}
 void download(Update u){if(busy||!usable())return;busy=true;progress=new AlertDialog.Builder(a).setTitle("正在下载 "+u.name).setMessage("从官方发布页下载并核对安装包和签名…").setCancelable(false).show();
  net.execute(()->{File tmp=new File(a.getCacheDir(),"pending-release.apk"),dst=UpdateFile.file(a);try{
   HttpsURLConnection c=open(u.url);try(InputStream in=c.getInputStream();OutputStream out=new BufferedOutputStream(new FileOutputStream(tmp))){UpdateRules.copyVerify(in,out,u.size,u.sha);}finally{c.disconnect();}
   verify(u,tmp);if(!tmp.renameTo(dst))throw new IOException("无法保存已验安装包");
   post(()->{busy=false;progress.dismiss();progress=null;staged=u;offerInstall();});
  }catch(Exception e){tmp.delete();String why=safeError(e);post(()->{busy=false;progress.dismiss();progress=null;say("下载或校验失败",why+"。没有安装任何内容。");});}});
 }
 void offerInstall(){if(!usable()||staged==null)return;
  if(!a.getPackageManager().canRequestPackageInstalls()){new AlertDialog.Builder(a).setTitle("允许来自小Git书的安装请求").setMessage("包名、版本、签名与下载摘要已核对。系统还需要你允许此应用发起安装；返回后仍需确认，不会静默更新。").setPositiveButton("前往系统设置",(d,w)->{try{waitingForSetting=true;a.startActivityForResult(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+a.getPackageName())),6401);}catch(Exception e){waitingForSetting=false;say("无法打开设置","请在系统设置中允许安装未知应用后重试。");}}).setNegativeButton("暂不安装",null).show();return;}
  new AlertDialog.Builder(a).setTitle("安装已校验的 "+staged.name+"？").setMessage("将打开 Android 安装器覆盖更新。请按系统提示操作，不需要卸载应用。").setPositiveButton("交给系统安装",(d,w)->{try{
   verify(staged,UpdateFile.file(a));Uri u=UpdateFile.uri();Intent i=new Intent(Intent.ACTION_VIEW).setDataAndType(u,UpdateFile.MIME).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);i.setClipData(ClipData.newRawUri("正式版 APK",u));a.startActivity(i);
  }catch(Exception e){say("无法启动安装器",safeError(e));}}).setNegativeButton("取消",null).show();
 }
 void settingResult(){waitingForSetting=false;if(a.getPackageManager().canRequestPackageInstalls())offerInstall();else say("没有开始安装","未知来源安装权限未打开。你仍可以使用当前版本。");}
}

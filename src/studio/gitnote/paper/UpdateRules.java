package studio.gitnote.paper;
import java.io.*;import java.net.*;import java.security.*;import java.util.*;
/** Trust boundary: no downloaded JS and no arbitrary URLs. */
public final class UpdateRules {
 static final String PKG="studio.gitnote.paper", REPO="WangShen007/xiaogitbook";
 static final String PREFIX="https://github.com/"+REPO+"/releases/download/";
 static final String MANIFEST="https://github.com/"+REPO+"/releases/latest/download/update.json";
 static final String RAW_MANIFEST="https://raw.githubusercontent.com/"+REPO+"/main/updates/latest.json";
 static final String PIN="0544f0bf669ac4360a228f7172a59cb32d3064308fd0ac378af136688f7b5a7a";
 static final int MAX=70*1024*1024;
 static String hex(byte[] b){StringBuilder s=new StringBuilder();for(byte v:b)s.append(String.format(Locale.ROOT,"%02x",v&255));return s.toString();}
 static boolean newer(long next,long installed){return next>installed&&next<=Integer.MAX_VALUE&&installed>0;}
 static void require(boolean ok,String why)throws IOException{if(!ok)throw new IOException(why);}
 static void checkMeta(String pkg,String version,long code,String hash,long size,String url)throws IOException{
   require(PKG.equals(pkg)&&version.matches("[0-9]{1,5}(?:\\.[0-9]{1,5}){1,3}")&&code>0&&code<=Integer.MAX_VALUE,"更新清单的应用或版本不匹配");
   require(hash.matches("[a-fA-F0-9]{64}")&&size>0&&size<=MAX,"更新清单的大小或校验值无效");
   require((PREFIX+"v"+version+"/xiaogitbook-"+version+".apk").equals(url),"不是本项目的正式 Release 安装包");
 }
 static boolean permitted(URL u){
   String h=u.getHost().toLowerCase(Locale.ROOT),p=u.getPath();
   if(!"https".equals(u.getProtocol())||u.getUserInfo()!=null||(u.getPort()!=-1&&u.getPort()!=443)||u.getRef()!=null)return false;
   if("github.com".equals(h))return u.getQuery()==null && (u.toString().equals(MANIFEST)||p.matches("/WangShen007/xiaogitbook/releases/download/v[0-9.]+/(?:update\\.json|xiaogitbook-[0-9.]+\\.apk)"));
   if("raw.githubusercontent.com".equals(h))return u.toString().equals(RAW_MANIFEST);
   return h.equals("release-assets.githubusercontent.com")||h.equals("objects.githubusercontent.com")||h.equals("github-releases.githubusercontent.com");
 }
 static void verifyPackage(long have,long next,String pkg,long apkCode,String installedFingerprint,String apkFingerprint)throws IOException{
   require(newer(next,have)&&next==apkCode&&PKG.equals(pkg),"包名或版本号不匹配，已停止安装");
   require(PIN.equals(installedFingerprint)&&PIN.equals(apkFingerprint),"签名与本机正式版本不符，已停止安装");
 }
 static void copyVerify(InputStream input,OutputStream output,long size,String sha)throws Exception{
   require(size>0&&size<=MAX,"安装包大小异常");
   MessageDigest md=MessageDigest.getInstance("SHA-256"); byte[] buf=new byte[32*1024];long n=0;int l;
   while((l=input.read(buf))!=-1){n+=l;require(n<=size,"安装包超出清单声明的大小");md.update(buf,0,l);output.write(buf,0,l);}
   require(n==size&&hex(md.digest()).equalsIgnoreCase(sha),"安装包内容校验失败，请重新下载");
 }
}

package studio.gitnote.paper;
import java.io.*;import java.net.*;import java.security.*;import javax.net.ssl.*;
public final class UpdateRulesTest {
 static int count;static void ok(boolean v,String n){if(!v)throw new AssertionError(n);System.out.println("PASS "+(++count)+" "+n);}
 interface Job{void run()throws Exception;} static void rejects(Job j,String n)throws Exception{try{j.run();}catch(IOException e){ok(true,n);return;}throw new AssertionError(n);}
 public static void main(String[] args)throws Exception{
 String pin=UpdateRules.PIN,name="1.4",u=UpdateRules.PREFIX+"v1.4/xiaogitbook-1.4.apk",pkg=UpdateRules.PKG;
 byte[] b="signed release test bytes".getBytes("UTF-8");String h=UpdateRules.hex(MessageDigest.getInstance("SHA-256").digest(b));
 ok(UpdateRules.newer(5,4),"1.3 to 1.4: update available");ok(!UpdateRules.newer(5,5),"current version: no update");ok(!UpdateRules.newer(4,5),"older release: no update");
 UpdateRules.checkMeta(pkg,name,5,h,b.length,u);ok(true,"manifest permits exact release asset");
 rejects(()->UpdateRules.checkMeta(pkg,name,5,h,b.length,"https://example.com/other.apk"),"outside repository rejected");
 rejects(()->UpdateRules.checkMeta(pkg,name,5,h,b.length,u+"?override"),"altered download location rejected");
 for(String a:new String[]{"http://github.com/WangShen007/xiaogitbook/releases/latest/download/update.json","https://user@github.com/WangShen007/xiaogitbook/releases/latest/download/update.json","https://github.com.example.org/file","https://release-assets.githubusercontent.com.example.org/blob","https://raw.githubusercontent.com/other/other/main/updates/latest.json"})ok(!UpdateRules.permitted(new URL(a)),"untrusted origin rejected");
 for(String a:new String[]{UpdateRules.MANIFEST,UpdateRules.RAW_MANIFEST,u,"https://release-assets.githubusercontent.com/github-production-release-asset/a?sig=mock"})ok(UpdateRules.permitted(new URL(a)),"allowed origin and path");
 UpdateRules.copyVerify(new ByteArrayInputStream(b),new ByteArrayOutputStream(),b.length,h);ok(true,"verified SHA-256 and length");
 byte[] bad=b.clone();bad[0]^=1;rejects(()->UpdateRules.copyVerify(new ByteArrayInputStream(bad),new ByteArrayOutputStream(),b.length,h),"corrupted bytes rejected");
 rejects(()->UpdateRules.copyVerify(new ByteArrayInputStream(b),new ByteArrayOutputStream(),b.length+1,h),"truncated response rejected");
 rejects(()->UpdateRules.copyVerify(new ByteArrayInputStream(b),new ByteArrayOutputStream(),b.length-1,h),"oversized response rejected");
 UpdateRules.verifyPackage(4,5,pkg,5,pin,pin);ok(true,"identity and pinned signer accepted");
 rejects(()->UpdateRules.verifyPackage(4,5,pkg,5,pin,h),"different signing certificate rejected");
 rejects(()->UpdateRules.verifyPackage(4,5,"other.app",5,pin,pin),"wrong package ID rejected");
 rejects(()->UpdateRules.verifyPackage(4,5,pkg,8,pin,pin),"wrong version code rejected");
 rejects(()->UpdateRules.verifyPackage(5,4,pkg,4,pin,pin),"downgrade rejected");
 InputStream interrupted=new InputStream(){public int read()throws IOException{throw new UnknownHostException("offline");}};
 rejects(()->UpdateRules.copyVerify(interrupted,new ByteArrayOutputStream(),b.length,h),"network/read error does not produce verified bytes");
 System.out.println(count+" checks passed.");
 }}

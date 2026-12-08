import {describe,it,expect} from "vitest";
import {inlineImageFiles} from "../src/mail-files";
import {parseMail,renderMailPreview} from "../src/mail-preview";
const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGMAAQAABQABDQottAAAAABJRU5ErkJggg==","base64");
const gif=Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7","base64");
function part(id:string,mime:string,body:Buffer):string[] {
 return ["--related",`Content-Type: ${mime}`,`Content-ID: <${id}>`,"Content-Disposition: inline","Content-Transfer-Encoding: base64","",body.toString("base64")];
}
function mail(html:string,parts:string[][]):ArrayBuffer {
 return new TextEncoder().encode([
  "Subject: Limits","MIME-Version: 1.0",'Content-Type: multipart/alternative; boundary="alternative"',"",
  "--alternative","Content-Type: text/plain","","Plain body",
  "--alternative",'Content-Type: multipart/related; boundary="related"',"",
  "--related","Content-Type: text/html","",html,...parts.flat(),"--related--","--alternative--",""
 ].join("\r\n")).buffer as ArrayBuffer;
}
describe("inline image limits",()=>{
 it("skips distinct images beyond the count limit and reports them",async()=>{
  const parsed=await parseMail(mail('<img src="cid:a"><img src="cid:b"><img src="cid:c">',[part("a","image/png",png),part("b","image/gif",gif),part("c","image/png",png)]));
  const referenced=new Set<string>();renderMailPreview(parsed,referenced);
  const skipped={count:0};
  const images=inlineImageFiles(parsed,referenced,{count:1,bytes:1e6},skipped);
  // c has the same bytes as a, so it reuses a's file and does not count again.
  expect(images.map(i=>i.contentId)).toEqual(["a","c"]);
  expect(new Set(images.map(i=>i.name)).size).toBe(1);
  expect(skipped.count).toBe(1);
 });
 it("skips images beyond the byte limit",async()=>{
  const parsed=await parseMail(mail('<img src="cid:a"><img src="cid:b">',[part("a","image/png",png),part("b","image/gif",gif)]));
  const referenced=new Set<string>();renderMailPreview(parsed,referenced);
  const skipped={count:0};
  const images=inlineImageFiles(parsed,referenced,{count:50,bytes:png.byteLength},skipped);
  expect(images.map(i=>i.contentId)).toEqual(["a"]);
  expect(skipped.count).toBe(1);
 });
 it("still collects cid references when plain text exists, and none without cid in HTML",async()=>{
  const withCid=await parseMail(mail('<p>x</p><img src="CID:a">',[part("a","image/png",png)]));
  const found=new Set<string>();
  expect(renderMailPreview(withCid,found)).toContain("Plain body");
  expect([...found]).toEqual(["a"]);
  const without=await parseMail(mail('<p>No images</p>',[]));
  const none=new Set<string>();
  expect(renderMailPreview(without,none)).toContain("Plain body");
  expect(none.size).toBe(0);
 });
});

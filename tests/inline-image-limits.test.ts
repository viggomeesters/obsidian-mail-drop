import {describe,it,expect,vi} from "vitest";
const convertSpy=vi.hoisted(()=>({calls:0}));
vi.mock("html-to-text",async original=>{
 const actual=await original<typeof import("html-to-text")>();
 return {...actual,convert:(...args:Parameters<typeof actual.convert>)=>{convertSpy.calls++;return actual.convert(...args);}};
});
import {inlineImageBudget,inlineImageFiles} from "../src/mail-files";
import {parseMail,renderMailPreview} from "../src/mail-preview";
import {importAttachments} from "../src/attachments";
const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGMAAQAABQABDQottAAAAABJRU5ErkJggg==","base64");
const gif=Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7","base64");
function part(id:string,mime:string,body:Buffer):string[] {
 return ["--related",`Content-Type: ${mime}`,`Content-ID: <${id}>`,"Content-Disposition: inline","Content-Transfer-Encoding: base64","",body.toString("base64")];
}
function mail(html:string,parts:string[][],subject="Limits"):ArrayBuffer {
 return new TextEncoder().encode([
  `Subject: ${subject}`,"MIME-Version: 1.0",'Content-Type: multipart/alternative; boundary="alternative"',"",
  "--alternative","Content-Type: text/plain","","Plain body",
  "--alternative",'Content-Type: multipart/related; boundary="related"',"",
  "--related","Content-Type: text/html","",html,...parts.flat(),"--related--","--alternative--",""
 ].join("\r\n")).buffer as ArrayBuffer;
}
async function images(html:string,parts:string[][],limits:{count:number;bytes:number}) {
 const parsed=await parseMail(mail(html,parts));
 const referenced=new Set<string>();renderMailPreview(parsed,referenced);
 const budget=inlineImageBudget(limits);
 return {files:inlineImageFiles(parsed,referenced,budget),budget};
}
describe("inline image limits",()=>{
 it("skips distinct images beyond the count limit and counts each skipped image once",async()=>{
  const {files,budget}=await images('<img src="cid:a"><img src="cid:b"><img src="cid:c"><img src="cid:d">',
   [part("a","image/png",png),part("b","image/gif",gif),part("c","image/png",png),part("d","image/gif",gif)],{count:1,bytes:1e6});
  // c has the same bytes as a and reuses its file; b and d are one skipped image.
  expect(files.map(i=>i.contentId)).toEqual(["a","c"]);
  expect(budget.skipped.size).toBe(1);
 });
 it("skips images beyond the byte limit",async()=>{
  const {files,budget}=await images('<img src="cid:a"><img src="cid:b">',[part("a","image/png",png),part("b","image/gif",gif)],{count:50,bytes:png.byteLength});
  expect(files.map(i=>i.contentId)).toEqual(["a"]);
  expect(budget.skipped.size).toBe(1);
 });
 it("parses HTML with plain text present only when it may contain cid references",async()=>{
  const withCid=await parseMail(mail('<p>x</p><img src="CID:a">',[part("a","image/png",png)]));
  const found=new Set<string>();convertSpy.calls=0;
  expect(renderMailPreview(withCid,found)).toContain("Plain body");
  expect([...found]).toEqual(["a"]);
  expect(convertSpy.calls).toBe(1);
  const encoded=await parseMail(mail('<img src="cid&#58;a">',[part("a","image/png",png)]));
  const encodedFound=new Set<string>();renderMailPreview(encoded,encodedFound);
  expect([...encodedFound]).toEqual(["a"]);
  const without=await parseMail(mail('<p>We decide on an acid test.</p>',[]));
  convertSpy.calls=0;
  expect(renderMailPreview(without,new Set())).toContain("Plain body");
  expect(convertSpy.calls).toBe(0);
 });
 it("shares the budget across all emails of one drop and reports skipped images",async()=>{
  const files=new Map<string,ArrayBuffer>();let note="# Note\n";
  const store={exists:(p:string)=>files.has(p),read:async(p:string)=>files.get(p)!,create:async(p:string,b:ArrayBuffer)=>{if(files.has(p))throw Error("Bestaat");files.set(p,b);},link:(p:string)=>`[[${p}]]`,append:async(fn:(s:string)=>string)=>{note=fn(note);}};
  const inputs=Array.from({length:3},(_,i)=>{
   const body=Buffer.concat([gif,Buffer.from(`pad-${i}`)]);
   const bytes=mail('<img src="cid:x">',[part("x","image/gif",body)],`Mail ${i}`);
   return {name:`mail-${i}.eml`,arrayBuffer:async()=>bytes};
  });
  const {inlineImageLimits}=await import("../src/mail-files");
  expect(Object.isFrozen(inlineImageLimits)).toBe(true);
  const result=await importAttachments(inputs,"attachments",store,new Date(2026,11,8),{preview:true,inlineImageLimits:{count:2,bytes:1e6}});
  expect(result.added).toBe(3);
  expect(result.skippedInlineImages).toBe(1);
  expect([...files.keys()].filter(p=>/inline-/.test(p))).toHaveLength(2);
  expect(note).toContain("Plain body");
 });
});

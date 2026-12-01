import { describe, expect, it } from "vitest";
import { localDate } from "../src/mail-format";
import { attachmentBlock, importAttachments, safeEmlName, findSameAttachment } from "../src/attachments";

const file = (name: string, content = "From: test@example.com\r\nSubject: Test\r\n\r\nOrigineel café\r\n") => ({name, arrayBuffer: async () => new TextEncoder().encode(content).buffer});
function fixture() {
 const binaries = new Map<string, ArrayBuffer>();
 let text = "# Mijn note\n\nBestaande tekst en selectie.\n";
 const store = {
  exists: (path: string) => binaries.has(path),
  read: async (path: string) => binaries.get(path)!,
  create: async (path: string, bytes: ArrayBuffer) => {if(binaries.has(path)) throw Error("Bestaat al"); binaries.set(path, bytes);},
  append: async (fn: (current: string) => string) => {text = fn(text);},
  link: (path: string) => `[[${path.split("/").pop()}]]`
 };
 return {binaries,store,text:()=>text};
}
const when = new Date(2026,9,23,10,0);
describe("originele mail als attachment",()=>{
 it("reuses renamed identical EML exports by bytes without merging unequal sources",async()=>{
  const f=fixture(),input=file("source.eml");
  const store={...f.store,findSame:(original:string,bytes:ArrayBuffer)=>findSameAttachment(original,bytes,[...f.binaries].map(([path,content])=>({path,name:path.split("/").pop()!,size:content.byteLength})),f.store.read)};
  await importAttachments([input],"map",store,when,{eventNoteV1:true,preview:true});
  const before=f.text();await importAttachments([file("renamed.eml")],"map",store,when,{eventNoteV1:true,preview:true});
  expect(f.binaries.size).toBe(1);expect(f.text()).toBe(before);
  await importAttachments([file("renamed.eml","Subject: Other\r\n\r\nOther body")],"map",store,when,{eventNoteV1:true,preview:true});
  expect(f.binaries.size).toBe(2);expect(f.text().match(/activity-message\|agent/g)).toHaveLength(2);
 });
 it("captures Event Notes with direct tool provenance, nested source headers and immutable retries",async()=>{
  const f=fixture(),input=file("event.eml");
  const result=await importAttachments([input],"map",f.store,when,{eventNoteV1:true,preview:true,author:"Not the sender"});
  expect(result.added).toBe(1);
  expect(f.text()).toContain("> [!activity-day|2026-10-23]");
  expect(f.text()).toContain('> [!activity-message|agent] Mail Drop <span class="activity-meta">10:00 · Obsidian</span>\n> <!-- viggobsidian:activity:v1 kind=result goal=mail-import-');
  expect(f.text()).not.toContain('`10:00 · Mail Drop');
  expect(f.text()).toContain("> > [!info]- Meer\n> > <!-- outlook-drop-preview:");
  expect(f.text()).toContain("> > **From:** test@example.com");
  expect(f.text()).toContain("Origineel café");
  expect(f.text()).not.toContain("Not the sender");
  expect(new Uint8Array(f.binaries.get("map/event.eml")!)).toEqual(new Uint8Array(await input.arrayBuffer()));
  const before=f.text();await importAttachments([input],"map",f.store,new Date(2026,9,24),{eventNoteV1:true,preview:true});
  expect(f.text()).toBe(before);expect(f.binaries.size).toBe(1);
 });
 it("distinguishes same-subject cards by sender and the last mail hop without enabling previews",async()=>{
  const f=fixture();
  const first=file("same.eml",[
   "Received: by mailbox.example (queued; 1 Dec local);",
   " Tue, 1 Dec 2026 10:12:00 +0100 (gateway; local time)",
   "Received: by relay.example; Tue, 1 Dec 2026 09:00:00 +0100",
   'From: "Zoë [[note]] %%Team%%" <zoe@example.com>',
   "Date: Mon, 30 Nov 2026 16:00:00 +0100",
   "Subject: Same subject","","First message"
  ].join("\r\n"));
  const second=file("same.eml",[
   "Received: by mailbox.example; 1",
   "From: alex@example.com",
   "Date: Tue, 1 Dec 2026 11:25:00 +0100",
   "Subject: Same subject","","Second message"
  ].join("\r\n"));

  const result=await importAttachments([first,second],"map",f.store,when,{eventNoteV1:true});

  expect(result.added).toBe(2);
  const local=(hour:number,minute:number)=>localDate(new Date(Date.UTC(2026,11,1,hour,minute)));
  const text=f.text();
  expect(text).toContain(`**Mail · Same subject**  \n> From Zoë &#91;&#91;note&#93;&#93; &#37;&#37;Team&#37;&#37; &#60;zoe@example.com&#62; · Received ${local(9,12)}  \n> [[same.eml]]`);
  expect(text).toContain(`**Mail · Same subject**  \n> From alex@example.com · Sent ${local(10,25)}  \n> [[same (2).eml]]`);
  expect(text).not.toContain("outlook-drop-preview:");
 });
 it("omits impossible or incomplete mail header dates",async()=>{
  const f=fixture(),input=file("event.eml",[
   "Received: by mailbox.example; Mon, 30 Feb 2026 10:12:00 +0100",
   "Date: 1","Subject: Example","","Body"
  ].join("\r\n"));
  await importAttachments([input],"map",f.store,when,{eventNoteV1:true});
  expect(f.text()).toContain("**Mail · Example**\n> [[event.eml]]");
 });
 it("enriches its Event Note preview once without a From header or rewriting a human link",async()=>{
  const f=fixture(),input=file("event.eml","Subject: Example\r\nDate: 1\r\n\r\nBody\r\n");
  await importAttachments([input],"map",f.store,when,{eventNoteV1:true});
  expect(f.text()).toContain("**Mail · Example**\n> [[event.eml]]");
  await importAttachments([input],"map",f.store,when,{eventNoteV1:true,preview:true});
  const before=f.text();await importAttachments([input],"map",f.store,when,{eventNoteV1:true,preview:true});
  expect(f.text()).toBe(before);expect(before.match(/activity-message\|agent/g)).toHaveLength(1);
  expect(before.match(/outlook-drop-preview:/g)).toHaveLength(1);
  const g=fixture();await g.store.append(s=>s+"\n[[event.eml]]\n");const human=g.text();
  await importAttachments([input],"map",g.store,when,{eventNoteV1:true,preview:true});expect(g.text()).toBe(human);
 });
 it("bewaart originele bytes naast de note en voegt het exacte voorbeeldblok toe",async()=>{
  const f=fixture(), input=file("Accepted Project Planning.eml");
  const result=await importAttachments([input],"00-inbox/voorbeeld",f.store,when);
  expect(result.added).toBe(1);
  expect(new Uint8Array(f.binaries.get("00-inbox/voorbeeld/"+input.name)!)).toEqual(new Uint8Array(await input.arrayBuffer()));
  expect(f.text()).toBe("# Mijn note\n\nBestaande tekst en selectie.\n\n# 📎 Test\n\nAdded on 23 Oct 2026 at 10:00\n\n[["+input.name+"]]\n");
 });
 it("ondersteunt meerdere mails en herhaalde drops zonder dubbele blokken",async()=>{
  const f=fixture(); const inputs=[file("een.eml"),file("twee.EML")];
  await importAttachments(inputs,"map",f.store,when);
  const before=f.text(); await importAttachments(inputs,"map",f.store,when);
  expect(f.binaries.size).toBe(2); expect(f.text()).toBe(before);
 });
 it("overschrijft gelijknamige verschillende mails nooit en hergebruikt de suffix bij herhalen",async()=>{
  const f=fixture(); await importAttachments([file("zelfde.eml","eerste")],"map",f.store,when);
  await importAttachments([file("zelfde.eml","tweede")],"map",f.store,when);
  expect(new TextDecoder().decode(f.binaries.get("map/zelfde.eml"))).toBe("eerste");
  expect(new TextDecoder().decode(f.binaries.get("map/zelfde (2).eml"))).toBe("tweede");
  const before=f.text(); await importAttachments([file("zelfde.eml","tweede")],"map",f.store,when);
  expect(f.text()).toBe(before); expect(f.binaries.size).toBe(2);
 });
 it("werkt in de vaultroot, zonder nieuwe Emails-map of mailconversie",async()=>{
  const f=fixture();await importAttachments([file("mail.eml")],"",f.store,when);
  expect([...f.binaries.keys()]).toEqual(["mail.eml"]);
 });
 it("registreert succesvolle mails ook als een andere mail onleesbaar is",async()=>{
  const f=fixture();const bad={name:"kapot.eml",arrayBuffer:async()=>{throw Error("niet leesbaar");}};
  const result=await importAttachments([file("goed.eml"),bad],"map",f.store,when);
  expect(result.added).toBe(1);expect(result.failures).toHaveLength(1);expect(f.text()).toContain("[[goed.eml]]");expect(f.text()).not.toContain("[[kapot.eml]]");
 });
 it("behoudt opgeslagen bron bij mislukte notewrite; opnieuw proberen herstelt zonder duplicaat",async()=>{
  const f=fixture();const append=f.store.append; f.store.append=async()=>{throw Error("note read-only");};
  await expect(importAttachments([file("mail.eml")],"map",f.store,when)).rejects.toThrow("mail.eml");
  expect(f.binaries.size).toBe(1);expect(f.text()).not.toContain("Attachment");
  f.store.append=append; await importAttachments([file("mail.eml")],"map",f.store,when);
  expect(f.binaries.size).toBe(1);expect(f.text()).toContain("[[mail.eml]]");
 });
 it("behoudt gelijktijdig toegevoegde menselijke tekst tijdens de atomische notewrite",async()=>{
  const f=fixture(); const append=f.store.append;
  f.store.append=async fn=>{await append(s=>s+"\nNet getypt.");await append(fn);};
  await importAttachments([file("mail.eml")],"map",f.store,when);
  expect(f.text()).toContain("Net getypt.");
 });
 it("maakt links veilig en formatteert datum/tijd zoals het voorbeeld",()=>{
  expect(safeEmlName("../x[[#|^\n.eml")).not.toMatch(/[\/\[\]#|^\n]/);
  expect(attachmentBlock("[[mail.eml]]",when)).toBe("# 📎 No subject\n\nAdded on 23 Oct 2026 at 10:00\n\n[[mail.eml]]\n");
 });
 it("past naamregel toe, bewaart ongelijke mailbytes en hergebruikt een eerder geïmporteerde naam",async()=>{
  const f=fixture();const options={nameMode:"date-kebab" as const,preview:true};
  const input=file("Nieuwe Mail.eml");await importAttachments([input],"map",f.store,when,options);
  expect(f.binaries.has("map/20261023-nieuwe-mail.eml")).toBe(true);
  await importAttachments([file("Nieuwe Mail.eml","Andere inhoud")],"map",f.store,when,options);
  expect(f.binaries.has("map/20261023-nieuwe-mail-2.eml")).toBe(true);
  const store={...f.store,findSame:async()=>"map/20261023-nieuwe-mail.eml"};
  const before=f.text();await importAttachments([input],"map",store,new Date(2026,9,24),options);
  expect(f.binaries.size).toBe(2);expect(f.text()).toBe(before);
 });

 it("herstelt H1 met paperclip bij koploze compactregistratie zonder preview of bytes te wijzigen",async()=>{
  const f=fixture(),input=file("kopproef.eml");
  const store={...f.store,append:async(fn:(s:string)=>string)=>{await f.store.append(fn);}};
  await importAttachments([input],"map",store,when,{preview:true});
  await f.store.append(s=>s.replace("# 📎 Test\n\nAdded on 23 Oct 2026 at 10:00", "📎 Toegevoegd op 23 okt 2026 om 10:00 · Legacy User")+"\nEigen slottekst.\n");
  await importAttachments([input],"map",store,when,{preview:true});
  expect(f.text()).toContain("# 📎 Test\n\nToegevoegd op");expect(f.text().match(/# 📎 Test/g)).toHaveLength(1);expect(f.text()).toContain("Eigen slottekst.");
  const before=f.text();await importAttachments([input],"map",store,when,{preview:true});expect(f.text()).toBe(before);expect(f.binaries.size).toBe(1);
 });

 it("adds an optional author without allowing Markdown injection",()=>{
  expect(attachmentBlock("[[mail.eml]]",when,"Subject","Alex\n![[image]]")).toContain("Added on 23 Oct 2026 at 10:00 · Alex &#33;&#91;&#91;image&#93;&#93;");
  expect(attachmentBlock("[[mail.eml]]",when,"Subject")).not.toContain("Viggo");
 });

});

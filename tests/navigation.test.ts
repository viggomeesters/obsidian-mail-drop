import {describe,expect,it} from "vitest";
import {isNavigationNote} from "../src/navigation";

describe("isNavigationNote",()=>{
 it("treats the vault-root home note as navigation",()=>{
  expect(isNavigationNote("HOME.md")).toBe(true);
  expect(isNavigationNote("Home.md")).toBe(true);
 });
 it("treats a top-level folder note as navigation",()=>{
  expect(isNavigationNote("dossiers/dossiers.md")).toBe(true);
  expect(isNavigationNote("inbox/inbox.md")).toBe(true);
 });
 it("keeps nested folder notes and ordinary notes as targets",()=>{
  expect(isNavigationNote("dossiers/huis/huis.md")).toBe(false);
  expect(isNavigationNote("inbox/20261204-mail/20261204-mail.md")).toBe(false);
  expect(isNavigationNote("notes/HOME.md")).toBe(false);
  expect(isNavigationNote("dossiers/overzicht.md")).toBe(false);
  expect(isNavigationNote("Dossiers/dossiers.md")).toBe(false);
  expect(isNavigationNote("scratch.md")).toBe(false);
 });
 it("reads the navigation markers from frontmatter",()=>{
  expect(isNavigationNote("dossiers/huis/index.md",{category:"index"})).toBe(true);
  expect(isNavigationNote("x/y.md",{layer:"navigation"})).toBe(true);
  expect(isNavigationNote("x/y.md",{layer:[" Navigation "]})).toBe(true);
  expect(isNavigationNote("x/y.md",{category:["project","index"]})).toBe(true);
 });
 it("ignores other or malformed frontmatter",()=>{
  expect(isNavigationNote("x/y.md",{layer:"wiki",category:"dossier"})).toBe(false);
  expect(isNavigationNote("x/y.md",{category:1,layer:null})).toBe(false);
  expect(isNavigationNote("x/y.md",null)).toBe(false);
 });
});

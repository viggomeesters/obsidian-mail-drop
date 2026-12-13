/** Navigation pages only route the reader; mail logged there lands in the wrong place. */
export const navigationRefusal="This note is a navigation page. Drop the email onto a dossier or inbox note instead.";

function hasValue(value:unknown,expected:string):boolean {
 const values=Array.isArray(value)?value:[value];
 return values.some(item=>typeof item==="string"&&item.trim().toLowerCase()===expected);
}

/**
 * True for the vault-root home note, the folder note of a top-level folder,
 * and any note marked `category: index` or `layer: navigation`.
 */
export function isNavigationNote(path:string,frontmatter?:Record<string,unknown>|null):boolean {
 const parts=path.split("/");
 if(parts.length===1&&parts[0].toLowerCase()==="home.md")return true;
 if(parts.length===2&&parts[1]===`${parts[0]}.md`)return true;
 return !!frontmatter&&(hasValue(frontmatter.category,"index")||hasValue(frontmatter.layer,"navigation"));
}

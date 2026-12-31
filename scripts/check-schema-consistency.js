const fs=require("fs"),path=require("path"),assert=require("assert");
const root=path.join(__dirname,".."),schema=JSON.parse(fs.readFileSync(path.join(root,"schema.json"),"utf8"));
const index=fs.readFileSync(path.join(root,"index.html"),"utf8"),skill=fs.readFileSync(path.join(root,"skills/cookbook-keeper/SKILL.md"),"utf8");
assert.strictEqual(schema.schemaVersion,2);assert.strictEqual(schema.contractVersion,"2.0.0");
for(const [tab,def] of Object.entries(schema.tabs)){
  const joined=def.headers.join(",");
  assert(index.replace(/\s+/g,"").includes(JSON.stringify(def.headers))||index.includes(joined),`index missing ${tab}`);
  assert(skill.includes(joined)||skill.includes(def.headers.join(", ")),`skill missing ${tab}`);
}
assert(!skill.includes("google_email"),"contributors must not store google_email");
console.log("schema consistency PASS",Object.keys(schema.tabs).length,"tabs");

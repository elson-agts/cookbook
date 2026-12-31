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
for(const marker of ["1469598103934665603","f3d1d5ec-ba86-4bbf-a813-8ec8868c644f","隨機 UUID"]){
  assert(index.includes(marker),`index missing identity marker ${marker}`);
  assert(skill.includes(marker),`skill missing identity marker ${marker}`);
  assert(JSON.stringify(schema).includes(marker),`schema missing identity marker ${marker}`);
}
assert(!skill.includes("查不到才建新 UUID")&&!skill.includes("（新 UUID"),"skill must not create random contributor UUID");
console.log("schema consistency PASS",Object.keys(schema.tabs).length,"tabs");

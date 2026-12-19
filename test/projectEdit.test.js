import test from "node:test";
import assert from "node:assert/strict";
import { newProjectPayload, projectChanges, projectForm, withField } from "../src/utils/projectEdit.js";

const original = projectForm({name:"Homes", budget:"₹ 1 Cr", budgetAmount:10000200,
  deadlineDate:"2027-01-01",status:"Review", details:{price:{min:1,max:100},bedrooms:[2,3],
    gallery:{photos:[{link:"/image.jpg"}]},location:{city:{name:"Pune"}}}});

test("patches only changed values and keeps the exact budget",()=>{
  assert.equal(original.budget,10000200);
  assert.deepEqual(projectChanges(original,{
    "details.price.min":0,"details.bedrooms":"2, 3","details.location.city.name":" Pune ",deadline:"",status:"Active",
  }),{details:{price:{min:0}},deadline:null,status:"Active"});
  assert.deepEqual(projectChanges(original,{"details.rera.ids":"ABC, DEF","details.bedrooms":"2,4"}),
    {details:{rera:{ids:["ABC","DEF"]},bedrooms:[2,4]}});
});

test("nested row edits retain sibling values",()=>{
  const plan={configuration:"2 BHK",carpet_area:{value:100,unit:"sqft"}};
  const edited=withField(plan,"carpet_area.value",800);
  assert.equal(edited.carpet_area.unit,"sqft");
  assert.equal(plan.carpet_area.value,100);
});

test("validates edits before submitting",()=>{
  assert.throws(()=>projectChanges(original,{name:" "}),/project name/);
  assert.throws(()=>projectChanges(original,{"details.price.min":101}),/Minimum price/);
  assert.throws(()=>projectChanges(original,{"details.bedrooms":"2,3BHK"}),/bedroom counts/);
});

test("manual creation defaults to Review and preserves nested fields and uploads", () => {
  assert.throws(() => newProjectPayload({}), /project name/);
  assert.throws(() => newProjectPayload({name:" "}), /project name/);
  assert.deepEqual(newProjectPayload({name:" Pine "}), {name:"Pine",status:"Review"});
  const url = "https://bucket.test/logo.png";
  const payload = newProjectPayload({name:"Pine",status:"Active","details.bedrooms":"2,3",
    "details.developer.logo":url,"details.developer.name":"Builder","details.gallery.photos":[{link:url}]});
  assert.deepEqual(payload, {name:"Pine",status:"Active",details:{
    bedrooms:[2,3],developer:{name:"Builder",logo:url},gallery:{photos:[{link:url}]}
  }});
});

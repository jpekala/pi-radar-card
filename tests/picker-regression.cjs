const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const registry = new Map();
class Element {
  constructor(tag='') {this.tag=tag;this.attrs=new Map();this.children=[];this.textContent='';this.value='';}
  setAttribute(k,v){this.attrs.set(k,String(v));}
  toggleAttribute(k,force){if(force)this.attrs.set(k,'');else this.attrs.delete(k);}
  hasAttribute(k){return this.attrs.has(k);}
  append(...nodes){this.children.push(...nodes);}
  add(n){this.append(n);}
}
class Shadow {
  constructor(){this.children=[];this.nodes={};}
  set innerHTML(s){this.html=s; for(const k of ['.setup','svg']) if(s.includes(k==='svg'?'<svg':'class="setup"')) this.nodes[k]=new Element(k);
    if(this.nodes['.setup']) this.nodes['.setup'].setAttribute('hidden','');
    for(const side of ['front','rear']) if(s.includes('id="'+side+'"')) {const group=new Element(side);const elements={path:new Element('path'),'.value':new Element('value')};group.querySelector=k=>elements[k]??null;this.nodes[side]=group;}}
  querySelector(k){return this.nodes[k]??null;}
  getElementById(k){return this.nodes[k]??null;}
  replaceChildren(){this.children=[];}
  append(...nodes){this.children.push(...nodes);}
}
class HTMLElement {attachShadow(){if(this.shadowRoot)throw Error('duplicate root');return this.shadowRoot=new Shadow();}dispatchEvent(e){this.lastEvent=e;this.listener?.(e);}}
const window={};
const document={createElement:tag=>new Element(tag)};
const context=vm.createContext({HTMLElement,window,document,Option:class{constructor(text,value){this.text=text;this.value=value;}},CustomEvent:class{constructor(type,opts){this.type=type;this.detail=opts.detail;}},customElements:{define:(name,cls)=>registry.set(name,cls)}});
vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../dist/pi-radar-card.js'),'utf8'),context);
const Card=registry.get('pi-radar-card'), Editor=registry.get('pi-radar-card-editor');
const json=x=>JSON.parse(JSON.stringify(x));
const entity=(state='on',device_class='motion')=>({state,attributes:{device_class}});
const generic='binary_sensor.hall', front='binary_sensor.pi_radar_a_front_motion', rear='binary_sensor.pi_radar_a_rear_motion';
const h=states=>({states});
assert.deepEqual(json(Card.getStubConfig(h({[generic]:entity(),[front]:entity(),[rear]:entity()}))),{front,rear});
assert.deepEqual(json(Card.getStubConfig(h({[front]:entity()}))),{front});
assert.deepEqual(json(Card.getStubConfig(h({'sensor.fake':entity(),[generic]:entity()}))),{front:generic});
assert.deepEqual(json(Card.getStubConfig(h({'sensor.fake':entity(),'binary_sensor.door':entity('on','door')}))),{front:''});
assert.deepEqual(json(Card.getStubConfig(undefined)),{front:''});
assert.ok(window.customCards.some(x=>x.type==='pi-radar-card'&&x.preview));
assert.ok(Card.getConfigElement().tag==='pi-radar-card-editor');
const card=new Card(), editor=new Editor();
card.setConfig(Card.getStubConfig(h({})));
const root=card.shadowRoot, svg=root.querySelector('svg'), setup=root.querySelector('.setup');
assert.ok(svg.hasAttribute('hidden')&&!setup.hasAttribute('hidden'));
editor.setConfig({front:''}); editor.hass=h({[generic]:entity(),[rear]:entity()});
let rearBefore=editor.shadowRoot.children[2].children[0];rearBefore.value=rear;rearBefore.onchange();assert.equal(editor.lastEvent,undefined);
editor.listener=e=>card.setConfig(e.detail.config);
const frontSelect=editor.shadowRoot.children[0].children[0];frontSelect.value=generic;frontSelect.onchange();
card.hass=h({[generic]:entity('on')});
assert.equal(card.shadowRoot,root);assert.equal(root.querySelector('svg'),svg);assert.ok(!svg.hasAttribute('hidden')&&setup.hasAttribute('hidden'));
const val=side=>root.getElementById(side).querySelector('.value').textContent;
assert.equal(val('front'),'Motion');assert.ok(root.getElementById('rear').hasAttribute('hidden'));
card.hass=h({[generic]:entity('off')});assert.equal(val('front'),'Clear');
card.hass=h({[generic]:entity('unavailable')});assert.equal(val('front'),'Unavailable');assert.ok(setup.hasAttribute('hidden'));
card.hass=h({});assert.equal(val('front'),'Unavailable');
card.setConfig({front,rear});card.hass=h({[front]:entity('off'),[rear]:entity('on')});assert.equal(val('front'),'Clear');assert.equal(val('rear'),'Motion');assert.ok(!root.getElementById('rear').hasAttribute('hidden'));
card.setConfig({front:''});assert.ok(svg.hasAttribute('hidden')&&!setup.hasAttribute('hidden'));
card.setConfig({front:generic});assert.ok(!svg.hasAttribute('hidden')&&setup.hasAttribute('hidden'));
assert.throws(()=>card.setConfig({front:'switch.bad'}));
assert.throws(()=>card.setConfig({front:generic,rear:generic}));
assert.throws(()=>card.setConfig({front:'',rear}));
console.log('PASS: preferred/single/fallback/nonbinary/no-sensor, editor registration, same-instance editor recovery, Motion/Clear/Unavailable/missing, dual/single, and invalid/duplicate config');

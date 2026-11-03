import{u as m,j as e,L as l}from"./app-BOTeFKPM.js";import{c as a,a as o}from"./wrench-Ba6oBUbd.js";import{S as x,H as h}from"./layout-DEA-a1Ub.js";import{A as u}from"./app-layout-5XYZrChh.js";import"./heading-BP4yz2IW.js";import"./button-BsBGbshZ.js";import"./input-CRPl7-rs.js";import"./index-CXsaPdEP.js";import"./x-BC7EeSuH.js";/**
 * @license lucide-react v0.475.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const y=[["rect",{width:"20",height:"14",x:"2",y:"3",rx:"2",key:"48i651"}],["line",{x1:"8",x2:"16",y1:"21",y2:"21",key:"1svkeh"}],["line",{x1:"12",x2:"12",y1:"17",y2:"21",key:"vw1qmm"}]],k=a("Monitor",y);/**
 * @license lucide-react v0.475.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const g=[["path",{d:"M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z",key:"a7tn18"}]],f=a("Moon",g);/**
 * @license lucide-react v0.475.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const b=[["circle",{cx:"12",cy:"12",r:"4",key:"4exip2"}],["path",{d:"M12 2v2",key:"tus03m"}],["path",{d:"M12 20v2",key:"1lh1kg"}],["path",{d:"m4.93 4.93 1.41 1.41",key:"149t6j"}],["path",{d:"m17.66 17.66 1.41 1.41",key:"ptbguv"}],["path",{d:"M2 12h2",key:"1t8f8n"}],["path",{d:"M20 12h2",key:"1q8mjw"}],["path",{d:"m6.34 17.66-1.41 1.41",key:"1m8zz5"}],["path",{d:"m19.07 4.93-1.41 1.41",key:"1shlcs"}]],j=a("Sun",b);function M({className:i="",...s}){const{appearance:n,updateAppearance:r}=m(),c=[{value:"light",icon:j,label:"Terang"},{value:"dark",icon:f,label:"Gelap"},{value:"system",icon:k,label:"Sistem"}];return e.jsx("div",{className:o("inline-flex divide-x border",i),...s,children:c.map(({value:t,icon:p,label:d})=>e.jsxs("button",{onClick:()=>r(t),"aria-pressed":n===t,className:o("flex items-center gap-2 px-4 py-2.5 text-sm transition-colors",n===t?"bg-foreground text-background font-semibold":"text-muted-foreground hover:bg-accent hover:text-foreground"),children:[e.jsx(p,{className:"size-4"}),d]},t))})}const v=[{title:"Mode tampilan",href:"/settings/appearance"}];function H(){return e.jsxs(u,{breadcrumbs:v,children:[e.jsx(l,{title:"Mode tampilan"}),e.jsx(x,{children:e.jsxs("div",{className:"space-y-6",children:[e.jsx(h,{title:"Mode tampilan",description:"Pilih mode terang, gelap, atau ikuti sistem untuk panel admin"}),e.jsx(M,{})]})})]})}export{H as default};

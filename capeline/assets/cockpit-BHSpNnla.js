import{a as e,o as t,r as n,s as r,t as i}from"./num-J4EMSLAT.js";(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n)}})();var a={LEFT:0,MIDDLE:1,RIGHT:2,ROTATE:0,DOLLY:1,PAN:2},o={ROTATE:0,PAN:1,DOLLY_PAN:2,DOLLY_ROTATE:3},s=`attached`,c=1e3,l=1001,u=1002,d=1003,f=1004,p=1005,m=1006,h=1007,g=1008,_=1009,v=1010,y=1011,b=1012,x=1013,S=1014,C=1015,w=1016,T=1017,E=1018,D=1020,O=35902,k=35899,A=1021,j=1022,M=1023,N=1026,ee=1027,P=1028,te=1029,ne=1030,re=1031,ie=1033,ae=33776,oe=33777,se=33778,ce=33779,le=35840,ue=35841,de=35842,fe=35843,pe=36196,me=37492,he=37496,ge=37488,_e=37489,ve=37490,ye=37491,be=37808,xe=37809,Se=37810,Ce=37811,we=37812,Te=37813,Ee=37814,et=37815,tt=37816,nt=37817,rt=37818,it=37819,at=37820,ot=37821,st=36492,F=36494,ct=36495,lt=36283,ut=36284,I=36285,dt=36286,L=2300,R=2301,ft=2302,pt=2303,mt=2400,ht=2401,gt=2402,_t=2500,vt=3200,yt=`srgb`,bt=`srgb-linear`,xt=`linear`,St=`srgb`,Ct=7680,wt=35044,Tt=35048,Et=2e3;function en(e){for(let t=e.length-1;t>=0;--t)if(e[t]>=65535)return!0;return!1}function tn(e){return ArrayBuffer.isView(e)&&!(e instanceof DataView)}function nn(e){return document.createElementNS(`http://www.w3.org/1999/xhtml`,e)}function rn(){let e=nn(`canvas`);return e.style.display=`block`,e}var an={};function on(...e){let t=`THREE.`+e.shift();console.log(t,...e)}function sn(e){let t=e[0];if(typeof t==`string`&&t.startsWith(`TSL:`)){let t=e[1];t&&t.isStackTrace?e[0]+=` `+t.getLocation():e[1]=`Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.`}return e}function z(...e){e=sn(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.warn(n.getError(t)):console.warn(t,...e)}}function B(...e){e=sn(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.error(n.getError(t)):console.error(t,...e)}}function cn(...e){let t=e.join(` `);t in an||(an[t]=!0,z(...e))}function ln(e,t,n){return new Promise(function(r,i){function a(){switch(e.clientWaitSync(t,e.SYNC_FLUSH_COMMANDS_BIT,0)){case e.WAIT_FAILED:i();break;case e.TIMEOUT_EXPIRED:setTimeout(a,n);break;default:r()}}setTimeout(a,n)})}var un={0:0,2:6,4:4,3:5,1:1,6:2,7:7,5:3},dn=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n!==void 0&&n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let r=n[e];if(r!==void 0){let e=r.indexOf(t);e!==-1&&r.splice(e,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let t=n.slice(0);for(let n=0,r=t.length;n<r;n++)t[n].call(this,e);e.target=null}}},fn=`00.01.02.03.04.05.06.07.08.09.0a.0b.0c.0d.0e.0f.10.11.12.13.14.15.16.17.18.19.1a.1b.1c.1d.1e.1f.20.21.22.23.24.25.26.27.28.29.2a.2b.2c.2d.2e.2f.30.31.32.33.34.35.36.37.38.39.3a.3b.3c.3d.3e.3f.40.41.42.43.44.45.46.47.48.49.4a.4b.4c.4d.4e.4f.50.51.52.53.54.55.56.57.58.59.5a.5b.5c.5d.5e.5f.60.61.62.63.64.65.66.67.68.69.6a.6b.6c.6d.6e.6f.70.71.72.73.74.75.76.77.78.79.7a.7b.7c.7d.7e.7f.80.81.82.83.84.85.86.87.88.89.8a.8b.8c.8d.8e.8f.90.91.92.93.94.95.96.97.98.99.9a.9b.9c.9d.9e.9f.a0.a1.a2.a3.a4.a5.a6.a7.a8.a9.aa.ab.ac.ad.ae.af.b0.b1.b2.b3.b4.b5.b6.b7.b8.b9.ba.bb.bc.bd.be.bf.c0.c1.c2.c3.c4.c5.c6.c7.c8.c9.ca.cb.cc.cd.ce.cf.d0.d1.d2.d3.d4.d5.d6.d7.d8.d9.da.db.dc.dd.de.df.e0.e1.e2.e3.e4.e5.e6.e7.e8.e9.ea.eb.ec.ed.ee.ef.f0.f1.f2.f3.f4.f5.f6.f7.f8.f9.fa.fb.fc.fd.fe.ff`.split(`.`),pn=1234567,mn=Math.PI/180,hn=180/Math.PI;function gn(){let e=Math.random()*0xffffffff|0,t=Math.random()*0xffffffff|0,n=Math.random()*0xffffffff|0,r=Math.random()*0xffffffff|0;return(fn[e&255]+fn[e>>8&255]+fn[e>>16&255]+fn[e>>24&255]+`-`+fn[t&255]+fn[t>>8&255]+`-`+fn[t>>16&15|64]+fn[t>>24&255]+`-`+fn[n&63|128]+fn[n>>8&255]+`-`+fn[n>>16&255]+fn[n>>24&255]+fn[r&255]+fn[r>>8&255]+fn[r>>16&255]+fn[r>>24&255]).toLowerCase()}function V(e,t,n){return Math.max(t,Math.min(n,e))}function _n(e,t){return(e%t+t)%t}function vn(e,t,n){return(1-n)*e+n*t}function yn(e){return 2**Math.floor(Math.log2(e))}function bn(e){switch(e.constructor){case Uint32Array:return 0xffffffff;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 0x7fffffff;case Int16Array:return 32767;case Int8Array:return 127}}function xn(e,t){if(t.constructor===Float32Array||typeof Float16Array<`u`&&t.constructor===Float16Array)return e;let n=bn(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.max(e/n,-1)}function Sn(e,t){if(t.constructor===Float32Array||typeof Float16Array<`u`&&t.constructor===Float16Array)return e;let n=bn(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.round(e*n)}var Cn={DEG2RAD:mn,RAD2DEG:hn,generateUUID:gn,clamp:V,euclideanModulo:_n,mapLinear:function(e,t,n,r,i){return r+(e-t)*(i-r)/(n-t)},inverseLerp:function(e,t,n){return e===t?0:(n-e)/(t-e)},lerp:vn,damp:function(e,t,n,r){return vn(e,t,1-Math.exp(-n*r))},pingpong:function(e,t=1){return t-Math.abs(_n(e,t*2)-t)},smoothstep:function(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t))*e*(3-2*e)},smootherstep:function(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t))*e*e*(e*(e*6-15)+10)},randInt:function(e,t){return e+Math.floor(Math.random()*(t-e+1))},randFloat:function(e,t){return e+Math.random()*(t-e)},randFloatSpread:function(e){return e*(.5-Math.random())},seededRandom:function(e){e!==void 0&&(pn=e);let t=pn+=0x6d2b79f5;return t=Math.imul(t^t>>>15,t|1),(((t^=t+Math.imul(t^t>>>7,t|61))^t>>>14)>>>0)/4294967296},degToRad:function(e){return e*mn},radToDeg:function(e){return e*hn},isPowerOfTwo:function(e){return e>0&&Number.isInteger(e)&&2**Math.round(Math.log2(e))===e},ceilPowerOfTwo:function(e){return 2**Math.ceil(Math.log2(e))},floorPowerOfTwo:yn,setQuaternionFromProperEuler:function(e,t,n,r,i){let a=Math.cos,o=Math.sin,s=a(n/2),c=o(n/2),l=a((t+r)/2),u=o((t+r)/2),d=a((t-r)/2),f=o((t-r)/2),p=a((r-t)/2),m=o((r-t)/2);switch(i){case`XYX`:e.set(s*u,c*d,c*f,s*l);break;case`YZY`:e.set(c*f,s*u,c*d,s*l);break;case`ZXZ`:e.set(c*d,c*f,s*u,s*l);break;case`XZX`:e.set(s*u,c*m,c*p,s*l);break;case`YXY`:e.set(c*p,s*u,c*m,s*l);break;case`ZYZ`:e.set(c*m,c*p,s*u,s*l);break;default:z(`MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: `+i)}},normalize:Sn,denormalize:xn},H=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw Error(`THREE.Vector2: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw Error(`THREE.Vector2: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6],this.y=r[1]*t+r[4]*n+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=V(this.x,e.x,t.x),this.y=V(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=V(this.x,e,t),this.y=V(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(V(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(V(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),r=Math.sin(t),i=this.x-e.x,a=this.y-e.y;return this.x=i*n-a*r+e.x,this.y=i*r+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},wn=class{constructor(e=0,t=0,n=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=r}static slerpFlat(e,t,n,r,i,a,o){let s=n[r+0],c=n[r+1],l=n[r+2],u=n[r+3],d=i[a+0],f=i[a+1],p=i[a+2],m=i[a+3];if(u!==m||s!==d||c!==f||l!==p){let e=s*d+c*f+l*p+u*m;e<0&&(d=-d,f=-f,p=-p,m=-m,e=-e);let t=1-o;if(e<.9995){let n=Math.acos(e),r=Math.sin(n);t=Math.sin(t*n)/r,o=Math.sin(o*n)/r,s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o}else{s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o;let e=1/Math.sqrt(s*s+c*c+l*l+u*u);s*=e,c*=e,l*=e,u*=e}}e[t]=s,e[t+1]=c,e[t+2]=l,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,r,i,a){let o=n[r],s=n[r+1],c=n[r+2],l=n[r+3],u=i[a],d=i[a+1],f=i[a+2],p=i[a+3];return e[t]=o*p+l*u+s*f-c*d,e[t+1]=s*p+l*d+c*u-o*f,e[t+2]=c*p+l*f+o*d-s*u,e[t+3]=l*p-o*u-s*d-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,r){return this._x=e,this._y=t,this._z=n,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,r=e._y,i=e._z,a=e._order,o=Math.cos,s=Math.sin,c=o(n/2),l=o(r/2),u=o(i/2),d=s(n/2),f=s(r/2),p=s(i/2);switch(a){case`XYZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`YXZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`ZXY`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`ZYX`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`YZX`:this._x=d*l*u+c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u-d*f*p;break;case`XZY`:this._x=d*l*u-c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u+d*f*p;break;default:z(`Quaternion: .setFromEuler() encountered an unknown order: `+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,r=Math.sin(n);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],r=t[4],i=t[8],a=t[1],o=t[5],s=t[9],c=t[2],l=t[6],u=t[10],d=n+o+u;if(d>0){let e=.5/Math.sqrt(d+1);this._w=.25/e,this._x=(l-s)*e,this._y=(i-c)*e,this._z=(a-r)*e}else if(n>o&&n>u){let e=2*Math.sqrt(1+n-o-u);this._w=(l-s)/e,this._x=.25*e,this._y=(r+a)/e,this._z=(i+c)/e}else if(o>u){let e=2*Math.sqrt(1+o-n-u);this._w=(i-c)/e,this._x=(r+a)/e,this._y=.25*e,this._z=(s+l)/e}else{let e=2*Math.sqrt(1+u-n-o);this._w=(a-r)/e,this._x=(i+c)/e,this._y=(s+l)/e,this._z=.25*e}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(V(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let r=Math.min(1,t/n);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x*=e,this._y*=e,this._z*=e,this._w*=e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=t._x,s=t._y,c=t._z,l=t._w;return this._x=n*l+a*o+r*c-i*s,this._y=r*l+a*s+i*o-n*c,this._z=i*l+a*c+n*s-r*o,this._w=a*l-n*o-r*s-i*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,r=-r,i=-i,a=-a,o=-o);let s=1-t;if(o<.9995){let e=Math.acos(o),c=Math.sin(e);s=Math.sin(s*e)/c,t=Math.sin(t*e)/c,this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this._onChangeCallback()}else this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),r=Math.sqrt(1-n),i=Math.sqrt(n);return this.set(r*Math.sin(e),r*Math.cos(e),i*Math.sin(t),i*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},U=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw Error(`THREE.Vector3: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw Error(`THREE.Vector3: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(En.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(En.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6]*r,this.y=i[1]*t+i[4]*n+i[7]*r,this.z=i[2]*t+i[5]*n+i[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=e.elements,a=1/(i[3]*t+i[7]*n+i[11]*r+i[15]);return this.x=(i[0]*t+i[4]*n+i[8]*r+i[12])*a,this.y=(i[1]*t+i[5]*n+i[9]*r+i[13])*a,this.z=(i[2]*t+i[6]*n+i[10]*r+i[14])*a,this}applyQuaternion(e){let t=this.x,n=this.y,r=this.z,i=e.x,a=e.y,o=e.z,s=e.w,c=2*(a*r-o*n),l=2*(o*t-i*r),u=2*(i*n-a*t);return this.x=t+s*c+a*u-o*l,this.y=n+s*l+o*c-i*u,this.z=r+s*u+i*l-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[4]*n+i[8]*r,this.y=i[1]*t+i[5]*n+i[9]*r,this.z=i[2]*t+i[6]*n+i[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=V(this.x,e.x,t.x),this.y=V(this.y,e.y,t.y),this.z=V(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=V(this.x,e,t),this.y=V(this.y,e,t),this.z=V(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(V(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,r=e.y,i=e.z,a=t.x,o=t.y,s=t.z;return this.x=r*s-i*o,this.y=i*a-n*s,this.z=n*o-r*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return Tn.copy(this).projectOnVector(e),this.sub(Tn)}reflect(e){return this.sub(Tn.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(V(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,r=this.z-e.z;return t*t+n*n+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let r=Math.sin(t)*e;return this.x=r*Math.sin(n),this.y=Math.cos(t)*e,this.z=r*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Tn=new U,En=new wn,W=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,r,i,a,o,s,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c)}set(e,t,n,r,i,a,o,s,c){let l=this.elements;return l[0]=e,l[1]=r,l[2]=o,l[3]=t,l[4]=i,l[5]=s,l[6]=n,l[7]=a,l[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[3],s=n[6],c=n[1],l=n[4],u=n[7],d=n[2],f=n[5],p=n[8],m=r[0],h=r[3],g=r[6],_=r[1],v=r[4],y=r[7],b=r[2],x=r[5],S=r[8];return i[0]=a*m+o*_+s*b,i[3]=a*h+o*v+s*x,i[6]=a*g+o*y+s*S,i[1]=c*m+l*_+u*b,i[4]=c*h+l*v+u*x,i[7]=c*g+l*y+u*S,i[2]=d*m+f*_+p*b,i[5]=d*h+f*v+p*x,i[8]=d*g+f*y+p*S,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8];return t*a*l-t*o*c-n*i*l+n*o*s+r*i*c-r*a*s}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=l*a-o*c,d=o*s-l*i,f=c*i-a*s,p=t*u+n*d+r*f;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return e[0]=u*m,e[1]=(r*c-l*n)*m,e[2]=(o*n-r*a)*m,e[3]=d*m,e[4]=(l*t-r*s)*m,e[5]=(r*i-o*t)*m,e[6]=f*m,e[7]=(n*s-c*t)*m,e[8]=(a*t-n*i)*m,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,r,i,a,o){let s=Math.cos(i),c=Math.sin(i);return this.set(n*s,n*c,-n*(s*a+c*o)+a+e,-r*c,r*s,-r*(-c*a+s*o)+o+t,0,0,1),this}scale(e,t){return cn(`Matrix3: .scale() is deprecated. Use .makeScale() instead.`),this.premultiply(er.makeScale(e,t)),this}rotate(e){return cn(`Matrix3: .rotate() is deprecated. Use .makeRotation() instead.`),this.premultiply(er.makeRotation(-e)),this}translate(e,t){return cn(`Matrix3: .translate() is deprecated. Use .makeTranslation() instead.`),this.premultiply(er.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<9;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},er=new W,tr=new W().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),nr=new W().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715),rr=function(){let e={enabled:!0,workingColorSpace:bt,spaces:{},convert:function(e,t,n){return this.enabled===!1||t===n||!t||!n||(this.spaces[t].transfer===`srgb`&&(e.r=ir(e.r),e.g=ir(e.g),e.b=ir(e.b)),this.spaces[t].primaries!==this.spaces[n].primaries&&(e.applyMatrix3(this.spaces[t].toXYZ),e.applyMatrix3(this.spaces[n].fromXYZ)),this.spaces[n].transfer===`srgb`&&(e.r=ar(e.r),e.g=ar(e.g),e.b=ar(e.b))),e},workingToColorSpace:function(e,t){return this.convert(e,this.workingColorSpace,t)},colorSpaceToWorking:function(e,t){return this.convert(e,t,this.workingColorSpace)},getPrimaries:function(e){return this.spaces[e].primaries},getTransfer:function(e){return e===``?xt:this.spaces[e].transfer},getToneMappingMode:function(e){return this.spaces[e].outputColorSpaceConfig.toneMappingMode||`standard`},getLuminanceCoefficients:function(e,t=this.workingColorSpace){return e.fromArray(this.spaces[t].luminanceCoefficients)},define:function(e){Object.assign(this.spaces,e)},_getMatrix:function(e,t,n){return e.copy(this.spaces[n].fromXYZ).multiply(this.spaces[t].toXYZ)},_getDrawingBufferColorSpace:function(e){return this.spaces[e].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(e=this.workingColorSpace){return this.spaces[e].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],n=[.2126,.7152,.0722],r=[.3127,.329];return e.define({[bt]:{primaries:t,whitePoint:r,transfer:xt,toXYZ:tr,fromXYZ:nr,luminanceCoefficients:n,workingColorSpaceConfig:{unpackColorSpace:yt},outputColorSpaceConfig:{drawingBufferColorSpace:yt}},[yt]:{primaries:t,whitePoint:r,transfer:St,toXYZ:tr,fromXYZ:nr,luminanceCoefficients:n,outputColorSpaceConfig:{drawingBufferColorSpace:yt}}}),e}();function ir(e){return e<.04045?e*.0773993808:(e*.9478672986+.0521327014)**2.4}function ar(e){return e<.0031308?e*12.92:1.055*e**.41666-.055}var or,sr=class{static getDataURL(e,t=`image/png`){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>`u`)return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{or===void 0&&(or=nn(`canvas`)),or.width=e.width,or.height=e.height;let t=or.getContext(`2d`);e instanceof ImageData?t.putImageData(e,0,0):t.drawImage(e,0,0,e.width,e.height),n=or}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap){let t=nn(`canvas`);t.width=e.width,t.height=e.height;let n=t.getContext(`2d`);n.drawImage(e,0,0,e.width,e.height);let r=n.getImageData(0,0,e.width,e.height),i=r.data;for(let e=0;e<i.length;e++)i[e]=ir(i[e]/255)*255;return n.putImageData(r,0,0),t}if(e.data){let t=e.data.slice(0);for(let e=0;e<t.length;e++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[e]=Math.floor(ir(t[e]/255)*255):t[e]=ir(t[e]);return{data:t,width:e.width,height:e.height}}return z(`ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied.`),e}},cr=0,lr=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:cr++}),this.uuid=gn(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<`u`&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<`u`&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t===null?e.set(0,0,0):e.set(t.width||0,t.height||0,t.depth||0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:``},r=this.data;if(r!==null){let e;if(Array.isArray(r)){e=[];for(let t=0,n=r.length;t<n;t++)r[t].isDataTexture?e.push(ur(r[t].image)):e.push(ur(r[t]))}else e=ur(r);n.url=e}return t||(e.images[this.uuid]=n),n}};function ur(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap?sr.getDataURL(e):e.data?{data:Array.from(e.data),width:e.width,height:e.height,type:e.data.constructor.name}:(z(`Texture: Unable to serialize Texture.`),{})}var dr=0,fr=new U,pr=class e extends dn{constructor(t=e.DEFAULT_IMAGE,n=e.DEFAULT_MAPPING,r=l,i=l,a=m,o=g,s=M,c=_,u=e.DEFAULT_ANISOTROPY,d=``){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:dr++}),this.uuid=gn(),this.name=``,this.source=new lr(t),this.mipmaps=[],this.mapping=n,this.channel=0,this.wrapS=r,this.wrapT=i,this.magFilter=a,this.minFilter=o,this.anisotropy=u,this.format=s,this.internalFormat=null,this.type=c,this.offset=new H(0,0),this.repeat=new H(1,1),this.center=new H(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new W,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=d,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(fr).x}get height(){return this.source.getSize(fr).y}get depth(){return this.source.getSize(fr).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){z(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?z(`Texture.setValues(): property '${t}' does not exist.`):r&&n&&r.isVector2&&n.isVector2||r&&n&&r.isVector3&&n.isVector3||r&&n&&r.isMatrix3&&n.isMatrix3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:`Texture`,generator:`Texture.toJSON`},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:`dispose`})}transformUv(e){if(this.mapping!==300)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case c:e.x-=Math.floor(e.x);break;case l:e.x=e.x<0?0:1;break;case u:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x-=Math.floor(e.x)}if(e.y<0||e.y>1)switch(this.wrapT){case c:e.y-=Math.floor(e.y);break;case l:e.y=e.y<0?0:1;break;case u:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y-=Math.floor(e.y)}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};pr.DEFAULT_IMAGE=null,pr.DEFAULT_MAPPING=300,pr.DEFAULT_ANISOTROPY=1;var G=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,r=1){this.x=e,this.y=t,this.z=n,this.w=r}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,r){return this.x=e,this.y=t,this.z=n,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw Error(`THREE.Vector4: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw Error(`THREE.Vector4: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w===void 0?1:e.w,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*r+a[12]*i,this.y=a[1]*t+a[5]*n+a[9]*r+a[13]*i,this.z=a[2]*t+a[6]*n+a[10]*r+a[14]*i,this.w=a[3]*t+a[7]*n+a[11]*r+a[15]*i,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){let t=V(e.w,-1,1);this.w=2*Math.acos(t);let n=Math.sqrt(1-t*t);return n<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/n,this.y=e.y/n,this.z=e.z/n),this}setAxisAngleFromRotationMatrix(e){let t,n,r,i,a=.01,o=.1,s=e.elements,c=s[0],l=s[4],u=s[8],d=s[1],f=s[5],p=s[9],m=s[2],h=s[6],g=s[10];if(Math.abs(l-d)<a&&Math.abs(u-m)<a&&Math.abs(p-h)<a){if(Math.abs(l+d)<o&&Math.abs(u+m)<o&&Math.abs(p+h)<o&&Math.abs(c+f+g-3)<o)return this.set(1,0,0,0),this;t=Math.PI;let e=(c+1)/2,s=(f+1)/2,_=(g+1)/2,v=(l+d)/4,y=(u+m)/4,b=(p+h)/4;return e>s&&e>_?e<a?(n=0,i=r=.707106781):(n=Math.sqrt(e),r=v/n,i=y/n):s>_?s<a?(n=.707106781,r=0,i=.707106781):(r=Math.sqrt(s),n=v/r,i=b/r):_<a?(r=n=.707106781,i=0):(i=Math.sqrt(_),n=y/i,r=b/i),this.set(n,r,i,t),this}let _=Math.sqrt((h-p)*(h-p)+(u-m)*(u-m)+(d-l)*(d-l));return Math.abs(_)<.001&&(_=1),this.x=(h-p)/_,this.y=(u-m)/_,this.z=(d-l)/_,this.w=Math.acos((c+f+g-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=V(this.x,e.x,t.x),this.y=V(this.y,e.y,t.y),this.z=V(this.z,e.z,t.z),this.w=V(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=V(this.x,e,t),this.y=V(this.y,e,t),this.z=V(this.z,e,t),this.w=V(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(V(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},mr=class extends dn{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:m,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new G(0,0,e,t),this.scissorTest=!1,this.viewport=new G(0,0,e,t),this.textures=[];let r=n.count;for(let i=0;i<r;i++)this.textures[i]=new pr({width:e,height:t,depth:n.depth}),this.textures[i].isRenderTargetTexture=!0,this.textures[i].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:m,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let e=0;e<this.textures.length;e++)this.textures[e].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let r=0,i=this.textures.length;r<i;r++){let i=this.textures[r],a=i.images?i.images[0]:i.image;a.width=e,a.height=t,a.depth=n,i.isData3DTexture!==!0&&(i.isArrayTexture=a.depth>1)}let r=this._depthTexture;this.textures.length===0&&r!==null&&r.renderTarget===this&&(r.image.width=e,r.image.height=t,r.image.depth=n),this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let n=Object.assign({},e.textures[t].image);this.textures[t].source=new lr(n)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null){if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture}else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:`dispose`})}},hr=class extends mr{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},gr=class extends pr{constructor(e=null,t=1,n=1,r=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=d,this.minFilter=d,this.wrapR=l,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}},_r=class extends pr{constructor(e=null,t=1,n=1,r=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=d,this.minFilter=d,this.wrapR=l,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}},K=class e{static{this.prototype.isMatrix4=!0}constructor(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h)}set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){let g=this.elements;return g[0]=e,g[4]=t,g[8]=n,g[12]=r,g[1]=i,g[5]=a,g[9]=o,g[13]=s,g[2]=c,g[6]=l,g[10]=u,g[14]=d,g[3]=f,g[7]=p,g[11]=m,g[15]=h,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new e().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,r=1/vr.setFromMatrixColumn(e,0).length(),i=1/vr.setFromMatrixColumn(e,1).length(),a=1/vr.setFromMatrixColumn(e,2).length();return t[0]=n[0]*r,t[1]=n[1]*r,t[2]=n[2]*r,t[3]=0,t[4]=n[4]*i,t[5]=n[5]*i,t[6]=n[6]*i,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,r=e.y,i=e.z,a=Math.cos(n),o=Math.sin(n),s=Math.cos(r),c=Math.sin(r),l=Math.cos(i),u=Math.sin(i);if(e.order===`XYZ`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=-s*u,t[8]=c,t[1]=n+r*c,t[5]=e-i*c,t[9]=-o*s,t[2]=i-e*c,t[6]=r+n*c,t[10]=a*s}else if(e.order===`YXZ`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e+i*o,t[4]=r*o-n,t[8]=a*c,t[1]=a*u,t[5]=a*l,t[9]=-o,t[2]=n*o-r,t[6]=i+e*o,t[10]=a*s}else if(e.order===`ZXY`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e-i*o,t[4]=-a*u,t[8]=r+n*o,t[1]=n+r*o,t[5]=a*l,t[9]=i-e*o,t[2]=-a*c,t[6]=o,t[10]=a*s}else if(e.order===`ZYX`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=r*c-n,t[8]=e*c+i,t[1]=s*u,t[5]=i*c+e,t[9]=n*c-r,t[2]=-c,t[6]=o*s,t[10]=a*s}else if(e.order===`YZX`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=i-e*u,t[8]=r*u+n,t[1]=u,t[5]=a*l,t[9]=-o*l,t[2]=-c*l,t[6]=n*u+r,t[10]=e-i*u}else if(e.order===`XZY`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=-u,t[8]=c*l,t[1]=e*u+i,t[5]=a*l,t[9]=n*u-r,t[2]=r*u-n,t[6]=o*l,t[10]=i*u+e}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(br,e,xr)}lookAt(e,t,n){let r=this.elements;return wr.subVectors(e,t),wr.lengthSq()===0&&(wr.z=1),wr.normalize(),Sr.crossVectors(n,wr),Sr.lengthSq()===0&&(Math.abs(n.z)===1?wr.x+=1e-4:wr.z+=1e-4,wr.normalize(),Sr.crossVectors(n,wr)),Sr.normalize(),Cr.crossVectors(wr,Sr),r[0]=Sr.x,r[4]=Cr.x,r[8]=wr.x,r[1]=Sr.y,r[5]=Cr.y,r[9]=wr.y,r[2]=Sr.z,r[6]=Cr.z,r[10]=wr.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[4],s=n[8],c=n[12],l=n[1],u=n[5],d=n[9],f=n[13],p=n[2],m=n[6],h=n[10],g=n[14],_=n[3],v=n[7],y=n[11],b=n[15],x=r[0],S=r[4],C=r[8],w=r[12],T=r[1],E=r[5],D=r[9],O=r[13],k=r[2],A=r[6],j=r[10],M=r[14],N=r[3],ee=r[7],P=r[11],te=r[15];return i[0]=a*x+o*T+s*k+c*N,i[4]=a*S+o*E+s*A+c*ee,i[8]=a*C+o*D+s*j+c*P,i[12]=a*w+o*O+s*M+c*te,i[1]=l*x+u*T+d*k+f*N,i[5]=l*S+u*E+d*A+f*ee,i[9]=l*C+u*D+d*j+f*P,i[13]=l*w+u*O+d*M+f*te,i[2]=p*x+m*T+h*k+g*N,i[6]=p*S+m*E+h*A+g*ee,i[10]=p*C+m*D+h*j+g*P,i[14]=p*w+m*O+h*M+g*te,i[3]=_*x+v*T+y*k+b*N,i[7]=_*S+v*E+y*A+b*ee,i[11]=_*C+v*D+y*j+b*P,i[15]=_*w+v*O+y*M+b*te,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[12],a=e[1],o=e[5],s=e[9],c=e[13],l=e[2],u=e[6],d=e[10],f=e[14],p=e[3],m=e[7],h=e[11],g=e[15],_=s*f-c*d,v=o*f-c*u,y=o*d-s*u,b=a*f-c*l,x=a*d-s*l,S=a*u-o*l;return t*(m*_-h*v+g*y)-n*(p*_-h*b+g*x)+r*(p*v-m*b+g*S)-i*(p*y-m*x+h*S)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[1],a=e[5],o=e[9],s=e[2],c=e[6],l=e[10];return t*(a*l-o*c)-n*(i*l-o*s)+r*(i*c-a*s)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=e[9],d=e[10],f=e[11],p=e[12],m=e[13],h=e[14],g=e[15],_=t*o-n*a,v=t*s-r*a,y=t*c-i*a,b=n*s-r*o,x=n*c-i*o,S=r*c-i*s,C=l*m-u*p,w=l*h-d*p,T=l*g-f*p,E=u*h-d*m,D=u*g-f*m,O=d*g-f*h,k=_*O-v*D+y*E+b*T-x*w+S*C;if(k===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let A=1/k;return e[0]=(o*O-s*D+c*E)*A,e[1]=(r*D-n*O-i*E)*A,e[2]=(m*S-h*x+g*b)*A,e[3]=(d*x-u*S-f*b)*A,e[4]=(s*T-a*O-c*w)*A,e[5]=(t*O-r*T+i*w)*A,e[6]=(h*y-p*S-g*v)*A,e[7]=(l*S-d*y+f*v)*A,e[8]=(a*D-o*T+c*C)*A,e[9]=(n*T-t*D-i*C)*A,e[10]=(p*x-m*y+g*_)*A,e[11]=(u*y-l*x-f*_)*A,e[12]=(o*w-a*E-s*C)*A,e[13]=(t*E-n*w+r*C)*A,e[14]=(m*v-p*b-h*_)*A,e[15]=(l*b-u*v+d*_)*A,this}scale(e){let t=this.elements,n=e.x,r=e.y,i=e.z;return t[0]*=n,t[4]*=r,t[8]*=i,t[1]*=n,t[5]*=r,t[9]*=i,t[2]*=n,t[6]*=r,t[10]*=i,t[3]*=n,t[7]*=r,t[11]*=i,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,r))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),r=Math.sin(t),i=1-n,a=e.x,o=e.y,s=e.z,c=i*a,l=i*o;return this.set(c*a+n,c*o-r*s,c*s+r*o,0,c*o+r*s,l*o+n,l*s-r*a,0,c*s-r*o,l*s+r*a,i*s*s+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,r,i,a){return this.set(1,n,i,0,e,1,a,0,t,r,1,0,0,0,0,1),this}compose(e,t,n){let r=this.elements,i=t._x,a=t._y,o=t._z,s=t._w,c=i+i,l=a+a,u=o+o,d=i*c,f=i*l,p=i*u,m=a*l,h=a*u,g=o*u,_=s*c,v=s*l,y=s*u,b=n.x,x=n.y,S=n.z;return r[0]=(1-(m+g))*b,r[1]=(f+y)*b,r[2]=(p-v)*b,r[3]=0,r[4]=(f-y)*x,r[5]=(1-(d+g))*x,r[6]=(h+_)*x,r[7]=0,r[8]=(p+v)*S,r[9]=(h-_)*S,r[10]=(1-(d+m))*S,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,n){let r=this.elements;e.x=r[12],e.y=r[13],e.z=r[14];let i=this.determinantAffine();if(i===0)return n.set(1,1,1),t.identity(),this;let a=vr.set(r[0],r[1],r[2]).length(),o=vr.set(r[4],r[5],r[6]).length(),s=vr.set(r[8],r[9],r[10]).length();i<0&&(a=-a),yr.copy(this);let c=1/a,l=1/o,u=1/s;return yr.elements[0]*=c,yr.elements[1]*=c,yr.elements[2]*=c,yr.elements[4]*=l,yr.elements[5]*=l,yr.elements[6]*=l,yr.elements[8]*=u,yr.elements[9]*=u,yr.elements[10]*=u,t.setFromRotationMatrix(yr),n.x=a,n.y=o,n.z=s,this}makePerspective(e,t,n,r,i,a,o=Et,s=!1){let c=this.elements,l=2*i/(t-e),u=2*i/(n-r),d=(t+e)/(t-e),f=(n+r)/(n-r),p,m;if(s)p=i/(a-i),m=a*i/(a-i);else if(o===2e3)p=-(a+i)/(a-i),m=-2*a*i/(a-i);else if(o===2001)p=-a/(a-i),m=-a*i/(a-i);else throw Error(`THREE.Matrix4.makePerspective(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,r,i,a,o=Et,s=!1){let c=this.elements,l=2/(t-e),u=2/(n-r),d=-(t+e)/(t-e),f=-(n+r)/(n-r),p,m;if(s)p=1/(a-i),m=a/(a-i);else if(o===2e3)p=-2/(a-i),m=-(a+i)/(a-i);else if(o===2001)p=-1/(a-i),m=-i/(a-i);else throw Error(`THREE.Matrix4.makeOrthographic(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=u,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<16;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},vr=new U,yr=new K,br=new U(0,0,0),xr=new U(1,1,1),Sr=new U,Cr=new U,wr=new U,Tr=new K,Er=new wn,ei=class e{constructor(t=0,n=0,r=0,i=e.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=n,this._z=r,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,r=this._order){return this._x=e,this._y=t,this._z=n,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let r=e.elements,i=r[0],a=r[4],o=r[8],s=r[1],c=r[5],l=r[9],u=r[2],d=r[6],f=r[10];switch(t){case`XYZ`:this._y=Math.asin(V(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-l,f),this._z=Math.atan2(-a,i)):(this._x=Math.atan2(d,c),this._z=0);break;case`YXZ`:this._x=Math.asin(-V(l,-1,1)),Math.abs(l)<.9999999?(this._y=Math.atan2(o,f),this._z=Math.atan2(s,c)):(this._y=Math.atan2(-u,i),this._z=0);break;case`ZXY`:this._x=Math.asin(V(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(s,i));break;case`ZYX`:this._y=Math.asin(-V(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(s,i)):(this._x=0,this._z=Math.atan2(-a,c));break;case`YZX`:this._z=Math.asin(V(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(-l,c),this._y=Math.atan2(-u,i)):(this._x=0,this._y=Math.atan2(o,f));break;case`XZY`:this._z=Math.asin(-V(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(o,i)):(this._x=Math.atan2(-l,f),this._y=0);break;default:z(`Euler: .setFromRotationMatrix() encountered an unknown order: `+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return Tr.makeRotationFromQuaternion(e),this.setFromRotationMatrix(Tr,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return Er.setFromEuler(this),this.setFromQuaternion(Er,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};ei.DEFAULT_ORDER=`XYZ`;var ti=class{constructor(){this.mask=1}set(e){this.mask=1<<e>>>0}enable(e){this.mask|=1<<e}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e}disable(e){this.mask&=~(1<<e)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return!!(this.mask&1<<e)}},ni=0,ri=new U,ii=new wn,ai=new K,oi=new U,si=new U,ci=new U,li=new wn,ui=new U(1,0,0),di=new U(0,1,0),fi=new U(0,0,1),pi={type:`added`},mi={type:`removed`},hi={type:`childadded`,child:null},gi={type:`childremoved`,child:null},_i=!0,vi=!0,yi=class e extends dn{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:ni++}),this.uuid=gn(),this.name=``,this.type=`Object3D`,this.parent=null,this.children=[],this.up=e.DEFAULT_UP.clone();let t=new U,n=new ei,r=new wn,i=new U(1,1,1);n._onChange(function(){r.setFromEuler(n,!1)}),r._onChange(function(){n.setFromQuaternion(r,void 0,!1)}),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:n},quaternion:{configurable:!0,enumerable:!0,value:r},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new K},normalMatrix:{value:new W}}),this.matrix=new K,this.matrixWorld=new K,this.matrixAutoUpdate=_i,this.matrixWorldAutoUpdate=vi,this.matrixWorldNeedsUpdate=!1,this.layers=new ti,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return ii.setFromAxisAngle(e,t),this.quaternion.multiply(ii),this}rotateOnWorldAxis(e,t){return ii.setFromAxisAngle(e,t),this.quaternion.premultiply(ii),this}rotateX(e){return this.rotateOnAxis(ui,e)}rotateY(e){return this.rotateOnAxis(di,e)}rotateZ(e){return this.rotateOnAxis(fi,e)}translateOnAxis(e,t){return ri.copy(e).applyQuaternion(this.quaternion),this.position.add(ri.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(ui,e)}translateY(e){return this.translateOnAxis(di,e)}translateZ(e){return this.translateOnAxis(fi,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(ai.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?oi.copy(e):oi.set(e,t,n);let r=this.parent;this.updateWorldMatrix(!0,!1),si.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?ai.lookAt(si,oi,this.up):ai.lookAt(oi,si,this.up),this.quaternion.setFromRotationMatrix(ai),r&&(ai.extractRotation(r.matrixWorld),ii.setFromRotationMatrix(ai),this.quaternion.premultiply(ii.invert()))}add(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return e===this?(B(`Object3D.add: object can't be added as a child of itself.`,e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(pi),hi.child=e,this.dispatchEvent(hi),hi.child=null):B(`Object3D.add: object not an instance of THREE.Object3D.`,e),this)}remove(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.remove(arguments[e]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(mi),gi.child=e,this.dispatchEvent(gi),gi.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),ai.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),ai.multiply(e.parent.matrixWorld)),e.applyMatrix4(ai),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(pi),hi.child=e,this.dispatchEvent(hi),hi.child=null,this}getObjectById(e){return this.getObjectByProperty(`id`,e)}getObjectByName(e){return this.getObjectByProperty(`name`,e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,r=this.children.length;n<r;n++){let r=this.children[n].getObjectByProperty(e,t);if(r!==void 0)return r}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let r=this.children;for(let i=0,a=r.length;i<a;i++)r[i].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(si,e,ci),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(si,li,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,r=e.z,i=this.matrix.elements;i[12]+=t-i[0]*t-i[4]*n-i[8]*r,i[13]+=n-i[1]*t-i[5]*n-i[9]*r,i[14]+=r-i[2]*t-i[6]*n-i[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let r=this.parent;if(e===!0&&r!==null&&r.updateWorldMatrix(!0,!1)===!0&&(n=!0),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let e=this.children;for(let t=0,r=e.length;t<r;t++)e[t].updateWorldMatrix(!1,!0,n)}return n}toJSON(e){let t=e===void 0||typeof e==`string`,n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:`Object`,generator:`Object3D.toJSON`});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,r.matrixWorldAutoUpdate=this.matrixWorldAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isMesh&&(r.count=this.count),this.isInstancedMesh&&(r.type=`InstancedMesh`,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON()),this.morphTexture!==null&&(r.morphTexture=this.morphTexture.toJSON(e))),this.isBatchedMesh&&(r.type=`BatchedMesh`,r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(e=>({...e,boundingBox:e.boundingBox?e.boundingBox.toJSON():void 0,boundingSphere:e.boundingSphere?e.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(e=>({...e})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(e),r.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function i(t,n){return t[n.uuid]===void 0&&(t[n.uuid]=n.toJSON(e)),n.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=i(e.geometries,this.geometry);let t=this.geometry.parameters;if(t!==void 0&&t.shapes!==void 0){let n=t.shapes;if(Array.isArray(n))for(let t=0,r=n.length;t<r;t++){let r=n[t];i(e.shapes,r)}else i(e.shapes,n)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(i(e.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0){if(Array.isArray(this.material)){let t=[];for(let n=0,r=this.material.length;n<r;n++)t.push(i(e.materials,this.material[n]));r.material=t}else r.material=i(e.materials,this.material)}if(this.children.length>0){r.children=[];for(let t=0;t<this.children.length;t++)r.children.push(this.children[t].toJSON(e).object)}if(this.animations.length>0){r.animations=[];for(let t=0;t<this.animations.length;t++){let n=this.animations[t];r.animations.push(i(e.animations,n))}}if(t){let t=a(e.geometries),r=a(e.materials),i=a(e.textures),o=a(e.images),s=a(e.shapes),c=a(e.skeletons),l=a(e.animations),u=a(e.nodes);t.length>0&&(n.geometries=t),r.length>0&&(n.materials=r),i.length>0&&(n.textures=i),o.length>0&&(n.images=o),s.length>0&&(n.shapes=s),c.length>0&&(n.skeletons=c),l.length>0&&(n.animations=l),u.length>0&&(n.nodes=u)}return n.object=r,n;function a(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot===null?null:e.pivot.clone(),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let t=0;t<e.children.length;t++){let n=e.children[t];this.add(n.clone())}return this}dispose(){this.dispatchEvent({type:`dispose`})}static get DEFAULT_MATRIX_AUTO_UPDATE(){return cn(`Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.`),_i}static set DEFAULT_MATRIX_AUTO_UPDATE(e){cn(`Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.`),_i=e}static get DEFAULT_MATRIX_WORLD_AUTO_UPDATE(){return cn(`Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.`),vi}static set DEFAULT_MATRIX_WORLD_AUTO_UPDATE(e){cn(`Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.`),vi=e}};yi.DEFAULT_UP=new U(0,1,0);var bi=class extends yi{constructor(){super(),this.isGroup=!0,this.type=`Group`}},xi={type:`move`},Si=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new bi,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new bi,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new U,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new U),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new bi,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new U,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new U,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:`connected`,data:e}),this}disconnect(e){return this.dispatchEvent({type:`disconnected`,data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let r=null,i=null,a=null,o=this._targetRay,s=this._grip,c=this._hand;if(e&&t.session.visibilityState!==`visible-blurred`){if(c&&e.hand){a=!0;for(let r of e.hand.values()){let e=t.getJointPose(r,n),i=this._getHandJoint(c,r);e!==null&&(i.matrix.fromArray(e.transform.matrix),i.matrix.decompose(i.position,i.quaternion,i.scale),i.matrixWorldNeedsUpdate=!0,i.jointRadius=e.radius),i.visible=e!==null}let r=c.joints[`index-finger-tip`],i=c.joints[`thumb-tip`],o=r.position.distanceTo(i.position);c.inputState.pinching&&o>.025?(c.inputState.pinching=!1,this.dispatchEvent({type:`pinchend`,handedness:e.handedness,target:this})):!c.inputState.pinching&&o<=.015&&(c.inputState.pinching=!0,this.dispatchEvent({type:`pinchstart`,handedness:e.handedness,target:this}))}else s!==null&&e.gripSpace&&(i=t.getPose(e.gripSpace,n))!==null&&(s.matrix.fromArray(i.transform.matrix),s.matrix.decompose(s.position,s.quaternion,s.scale),s.matrixWorldNeedsUpdate=!0,i.linearVelocity?(s.hasLinearVelocity=!0,s.linearVelocity.copy(i.linearVelocity)):s.hasLinearVelocity=!1,i.angularVelocity?(s.hasAngularVelocity=!0,s.angularVelocity.copy(i.angularVelocity)):s.hasAngularVelocity=!1,s.eventsEnabled&&s.dispatchEvent({type:`gripUpdated`,data:e,target:this}));o!==null&&((r=t.getPose(e.targetRaySpace,n))===null&&i!==null&&(r=i),r!==null&&(o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,r.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(r.linearVelocity)):o.hasLinearVelocity=!1,r.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(r.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(xi)))}return o!==null&&(o.visible=r!==null),s!==null&&(s.visible=i!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new bi;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},Ci={aliceblue:0xf0f8ff,antiquewhite:0xfaebd7,aqua:65535,aquamarine:8388564,azure:0xf0ffff,beige:0xf5f5dc,bisque:0xffe4c4,black:0,blanchedalmond:0xffebcd,blue:255,blueviolet:9055202,brown:0xa52a2a,burlywood:0xdeb887,cadetblue:6266528,chartreuse:8388352,chocolate:0xd2691e,coral:0xff7f50,cornflowerblue:6591981,cornsilk:0xfff8dc,crimson:0xdc143c,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:0xb8860b,darkgray:0xa9a9a9,darkgreen:25600,darkgrey:0xa9a9a9,darkkhaki:0xbdb76b,darkmagenta:9109643,darkolivegreen:5597999,darkorange:0xff8c00,darkorchid:0x9932cc,darkred:9109504,darksalmon:0xe9967a,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:0xff1493,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:0xb22222,floralwhite:0xfffaf0,forestgreen:2263842,fuchsia:0xff00ff,gainsboro:0xdcdcdc,ghostwhite:0xf8f8ff,gold:0xffd700,goldenrod:0xdaa520,gray:8421504,green:32768,greenyellow:0xadff2f,grey:8421504,honeydew:0xf0fff0,hotpink:0xff69b4,indianred:0xcd5c5c,indigo:4915330,ivory:0xfffff0,khaki:0xf0e68c,lavender:0xe6e6fa,lavenderblush:0xfff0f5,lawngreen:8190976,lemonchiffon:0xfffacd,lightblue:0xadd8e6,lightcoral:0xf08080,lightcyan:0xe0ffff,lightgoldenrodyellow:0xfafad2,lightgray:0xd3d3d3,lightgreen:9498256,lightgrey:0xd3d3d3,lightpink:0xffb6c1,lightsalmon:0xffa07a,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:0xb0c4de,lightyellow:0xffffe0,lime:65280,limegreen:3329330,linen:0xfaf0e6,magenta:0xff00ff,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:0xba55d3,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:0xc71585,midnightblue:1644912,mintcream:0xf5fffa,mistyrose:0xffe4e1,moccasin:0xffe4b5,navajowhite:0xffdead,navy:128,oldlace:0xfdf5e6,olive:8421376,olivedrab:7048739,orange:0xffa500,orangered:0xff4500,orchid:0xda70d6,palegoldenrod:0xeee8aa,palegreen:0x98fb98,paleturquoise:0xafeeee,palevioletred:0xdb7093,papayawhip:0xffefd5,peachpuff:0xffdab9,peru:0xcd853f,pink:0xffc0cb,plum:0xdda0dd,powderblue:0xb0e0e6,purple:8388736,rebeccapurple:6697881,red:0xff0000,rosybrown:0xbc8f8f,royalblue:4286945,saddlebrown:9127187,salmon:0xfa8072,sandybrown:0xf4a460,seagreen:3050327,seashell:0xfff5ee,sienna:0xa0522d,silver:0xc0c0c0,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:0xfffafa,springgreen:65407,steelblue:4620980,tan:0xd2b48c,teal:32896,thistle:0xd8bfd8,tomato:0xff6347,turquoise:4251856,violet:0xee82ee,wheat:0xf5deb3,white:0xffffff,whitesmoke:0xf5f5f5,yellow:0xffff00,yellowgreen:0x9acd32},wi={h:0,s:0,l:0},Ti={h:0,s:0,l:0};function Ei(e,t,n){return n<0&&(n+=1),n>1&&--n,n<1/6?e+(t-e)*6*n:n<.5?t:n<2/3?e+(t-e)*6*(2/3-n):e}var q=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let t=e;t&&t.isColor?this.copy(t):typeof t==`number`?this.setHex(t):typeof t==`string`&&this.setStyle(t)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=yt){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,rr.colorSpaceToWorking(this,t),this}setRGB(e,t,n,r=rr.workingColorSpace){return this.r=e,this.g=t,this.b=n,rr.colorSpaceToWorking(this,r),this}setHSL(e,t,n,r=rr.workingColorSpace){if(e=_n(e,1),t=V(t,0,1),n=V(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,i=2*n-r;this.r=Ei(i,r,e+1/3),this.g=Ei(i,r,e),this.b=Ei(i,r,e-1/3)}return rr.colorSpaceToWorking(this,r),this}setStyle(e,t=yt){function n(t){t!==void 0&&parseFloat(t)<1&&z(`Color: Alpha component of `+e+` will be ignored.`)}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(e)){let i,a=r[1],o=r[2];switch(a){case`rgb`:case`rgba`:if(i=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(255,parseInt(i[1],10))/255,Math.min(255,parseInt(i[2],10))/255,Math.min(255,parseInt(i[3],10))/255,t);if(i=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(100,parseFloat(i[1]))/100,Math.min(100,parseFloat(i[2]))/100,Math.min(100,parseFloat(i[3]))/100,t);break;case`hsl`:case`hsla`:if(i=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setHSL(parseFloat(i[1])/360,parseFloat(i[2])/100,parseFloat(i[3])/100,t);break;default:z(`Color: Unknown color model `+e)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(e)){let n=r[1],i=n.length;if(i===3)return this.setRGB(parseInt(n.charAt(0),16)/15,parseInt(n.charAt(1),16)/15,parseInt(n.charAt(2),16)/15,t);if(i===6)return this.setHex(parseInt(n,16),t);z(`Color: Invalid hex color `+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=yt){let n=Ci[e.toLowerCase()];return n===void 0?z(`Color: Unknown color `+e):this.setHex(n,t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=ir(e.r),this.g=ir(e.g),this.b=ir(e.b),this}copyLinearToSRGB(e){return this.r=ar(e.r),this.g=ar(e.g),this.b=ar(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=yt){return rr.workingToColorSpace(ea.copy(this),e),Math.round(V(ea.r*255,0,255))*65536+Math.round(V(ea.g*255,0,255))*256+Math.round(V(ea.b*255,0,255))}getHexString(e=yt){return(`000000`+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=rr.workingColorSpace){rr.workingToColorSpace(ea.copy(this),t);let n=ea.r,r=ea.g,i=ea.b,a=Math.max(n,r,i),o=Math.min(n,r,i),s,c,l=(o+a)/2;if(o===a)c=s=0;else{let e=a-o;switch(c=l<=.5?e/(a+o):e/(2-a-o),a){case n:s=(r-i)/e+(r<i?6:0);break;case r:s=(i-n)/e+2;break;case i:s=(n-r)/e+4}s/=6}return e.h=s,e.s=c,e.l=l,e}getRGB(e,t=rr.workingColorSpace){return rr.workingToColorSpace(ea.copy(this),t),e.r=ea.r,e.g=ea.g,e.b=ea.b,e}getStyle(e=yt){rr.workingToColorSpace(ea.copy(this),e);let t=ea.r,n=ea.g,r=ea.b;return e===`srgb`?`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(r*255)})`:`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${r.toFixed(3)})`}offsetHSL(e,t,n){return this.getHSL(wi),this.setHSL(wi.h+e,wi.s+t,wi.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(wi),e.getHSL(Ti),wi.s===0&&(wi.h=Ti.h),Ti.s===0&&(Ti.h=wi.h);let n=vn(wi.h,Ti.h,t),r=vn(wi.s,Ti.s,t),i=vn(wi.l,Ti.l,t);return this.setHSL(n,r,i),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,r=this.b,i=e.elements;return this.r=i[0]*t+i[3]*n+i[6]*r,this.g=i[1]*t+i[4]*n+i[7]*r,this.b=i[2]*t+i[5]*n+i[8]*r,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},ea=new q;q.NAMES=Ci;var ta=class e{constructor(e,t=25e-5){this.isFogExp2=!0,this.name=``,this.color=new q(e),this.density=t}clone(){return new e(this.color,this.density)}toJSON(){return{type:`FogExp2`,name:this.name,color:this.color.getHex(),density:this.density}}},na=class extends yi{constructor(){super(),this.isScene=!0,this.type=`Scene`,this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new ei,this.environmentIntensity=1,this.environmentRotation=new ei,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background===null?null:e.background.clone(),this.environment=e.environment===null?null:e.environment.clone(),this.fog=e.fog===null?null:e.fog.clone(),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial===null?null:e.overrideMaterial.clone(),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},ra=new U,ia=new U,aa=new U,oa=new U,sa=new U,ca=new U,la=new U,ua=new U,da=new U,fa=new U,pa=new G,ma=new G,ha=new G,ga=class e{constructor(e=new U,t=new U,n=new U){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,r){r.subVectors(n,t),ra.subVectors(e,t),r.cross(ra);let i=r.lengthSq();return i>0?r.multiplyScalar(1/Math.sqrt(i)):r.set(0,0,0)}static getBarycoord(e,t,n,r,i){ra.subVectors(r,t),ia.subVectors(n,t),aa.subVectors(e,t);let a=ra.dot(ra),o=ra.dot(ia),s=ra.dot(aa),c=ia.dot(ia),l=ia.dot(aa),u=a*c-o*o;if(u===0)return i.set(0,0,0),null;let d=1/u,f=(c*s-o*l)*d,p=(a*l-o*s)*d;return i.set(1-f-p,p,f)}static containsPoint(e,t,n,r){return this.getBarycoord(e,t,n,r,oa)!==null&&oa.x>=0&&oa.y>=0&&oa.x+oa.y<=1}static getInterpolation(e,t,n,r,i,a,o,s){return this.getBarycoord(e,t,n,r,oa)===null?(s.x=0,s.y=0,`z`in s&&(s.z=0),`w`in s&&(s.w=0),null):(s.setScalar(0),s.addScaledVector(i,oa.x),s.addScaledVector(a,oa.y),s.addScaledVector(o,oa.z),s)}static getInterpolatedAttribute(e,t,n,r,i,a){return pa.setScalar(0),ma.setScalar(0),ha.setScalar(0),pa.fromBufferAttribute(e,t),ma.fromBufferAttribute(e,n),ha.fromBufferAttribute(e,r),a.setScalar(0),a.addScaledVector(pa,i.x),a.addScaledVector(ma,i.y),a.addScaledVector(ha,i.z),a}static isFrontFacing(e,t,n,r){return ra.subVectors(n,t),ia.subVectors(e,t),ra.cross(ia).dot(r)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,r){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[r]),this}setFromAttributeAndIndices(e,t,n,r){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,r),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return ra.subVectors(this.c,this.b),ia.subVectors(this.a,this.b),ra.cross(ia).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return e.getNormal(this.a,this.b,this.c,t)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,n){return e.getBarycoord(t,this.a,this.b,this.c,n)}getInterpolation(t,n,r,i,a){return e.getInterpolation(t,this.a,this.b,this.c,n,r,i,a)}containsPoint(t){return e.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return e.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,r=this.b,i=this.c,a,o;sa.subVectors(r,n),ca.subVectors(i,n),ua.subVectors(e,n);let s=sa.dot(ua),c=ca.dot(ua);if(s<=0&&c<=0)return t.copy(n);da.subVectors(e,r);let l=sa.dot(da),u=ca.dot(da);if(l>=0&&u<=l)return t.copy(r);let d=s*u-l*c;if(d<=0&&s>=0&&l<=0&&s-l>0)return a=s/(s-l),t.copy(n).addScaledVector(sa,a);fa.subVectors(e,i);let f=sa.dot(fa),p=ca.dot(fa);if(p>=0&&f<=p)return t.copy(i);let m=f*c-s*p;if(m<=0&&c>=0&&p<=0)return o=c/(c-p),t.copy(n).addScaledVector(ca,o);let h=l*p-f*u;if(h<=0&&u-l>=0&&f-p>=0)return la.subVectors(i,r),o=(u-l)/(u-l+(f-p)),t.copy(r).addScaledVector(la,o);let g=1/(h+m+d);return a=m*g,o=d*g,t.copy(n).addScaledVector(sa,a).addScaledVector(ca,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},_a=class{constructor(e=new U(1/0,1/0,1/0),t=new U(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(ya.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(ya.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=ya.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute(`position`);if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let t=0,n=r.count;t<n;t++)e.isMesh===!0?e.getVertexPosition(t,ya):ya.fromBufferAttribute(r,t),ya.applyMatrix4(e.matrixWorld),this.expandByPoint(ya);else e.boundingBox===void 0?(n.boundingBox===null&&n.computeBoundingBox(),ba.copy(n.boundingBox)):(e.boundingBox===null&&e.computeBoundingBox(),ba.copy(e.boundingBox)),ba.applyMatrix4(e.matrixWorld),this.union(ba)}let r=e.children;for(let e=0,n=r.length;e<n;e++)this.expandByObject(r[e],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return!e.isEmpty()&&(this.clampPoint(e.center,ya),ya.distanceToSquared(e.center)<=e.radius*e.radius)}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty()||(this.getCenter(eo),to.subVectors(this.max,eo),xa.subVectors(e.a,eo),Sa.subVectors(e.b,eo),Ca.subVectors(e.c,eo),!ao(io,xa,Sa,Ca,to)))return!1;wa.subVectors(Sa,xa),Ta.subVectors(Ca,Sa),Ea.subVectors(xa,Ca);let t=[0,-wa.z,wa.y,0,-Ta.z,Ta.y,0,-Ea.z,Ea.y,wa.z,0,-wa.x,Ta.z,0,-Ta.x,Ea.z,0,-Ea.x,-wa.y,wa.x,0,-Ta.y,Ta.x,0,-Ea.y,Ea.x,0];return ao(t,xa,Sa,Ca,to)?(no.crossVectors(wa,Ta),t=[no.x,no.y,no.z],ao(t,xa,Sa,Ca,to)):!1}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,ya).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(ya).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()||(va[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),va[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),va[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),va[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),va[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),va[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),va[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),va[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(va)),this}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},va=[new U,new U,new U,new U,new U,new U,new U,new U],ya=new U,ba=new _a,xa=new U,Sa=new U,Ca=new U,wa=new U,Ta=new U,Ea=new U,eo=new U,to=new U,no=new U,ro=new U,io=[1,0,0,0,1,0,0,0,1];function ao(e,t,n,r,i){for(let a=0,o=e.length-3;a<=o;a+=3){ro.fromArray(e,a);let o=i.x*Math.abs(ro.x)+i.y*Math.abs(ro.y)+i.z*Math.abs(ro.z),s=t.dot(ro),c=n.dot(ro),l=r.dot(ro);if(Math.max(-Math.max(s,c,l),Math.min(s,c,l))>o)return!1}return!0}var oo=new U,so=new H,co=0,lo=class extends dn{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw TypeError(`THREE.BufferAttribute: array should be a Typed Array.`);this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:co++}),this.name=``,this.array=e,this.itemSize=t,this.count=e===void 0?0:e.length/t,this.normalized=n,this.usage=wt,this.updateRanges=[],this.gpuType=C,this.version=0,this._normalizationScale=e===void 0?void 0:bn(e)}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let r=0,i=this.itemSize;r<i;r++)this.array[e+r]=t.array[n+r];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)so.fromBufferAttribute(this,t),so.applyMatrix3(e),this.setXY(t,so.x,so.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)oo.fromBufferAttribute(this,t),oo.applyMatrix3(e),this.setXYZ(t,oo.x,oo.y,oo.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)oo.fromBufferAttribute(this,t),oo.applyMatrix4(e),this.setXYZ(t,oo.x,oo.y,oo.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)oo.fromBufferAttribute(this,t),oo.applyNormalMatrix(e),this.setXYZ(t,oo.x,oo.y,oo.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)oo.fromBufferAttribute(this,t),oo.transformDirection(e),this.setXYZ(t,oo.x,oo.y,oo.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this}setXYZW(e,t,n,r,i){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r),i=this._normalize(i)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this.array[e+3]=i,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:`dispose`})}_denormalize(e){let t=this._normalizationScale;return t===void 0?xn(e,this.array):Math.max(e/t,-1)}_normalize(e){let t=this._normalizationScale;return t===void 0?Sn(e,this.array):Math.round(e*t)}},uo=class extends lo{constructor(e,t,n){super(new Uint16Array(e),t,n)}},fo=class extends lo{constructor(e,t,n){super(new Uint32Array(e),t,n)}},po=class extends lo{constructor(e,t,n){super(new Float32Array(e),t,n)}},mo=new _a,ho=new U,go=new U,_o=class{constructor(e=new U,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t===void 0?mo.setFromPoints(e).getCenter(n):n.copy(t);let r=0;for(let t=0,i=e.length;t<i;t++)r=Math.max(r,n.distanceToSquared(e[t]));return this.radius=Math.sqrt(r),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return this.radius>=0&&e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){if(this.isEmpty()||e.isEmpty())return!1;let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius*=e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;ho.subVectors(e,this.center);let t=ho.lengthSq();if(t>this.radius*this.radius){let e=Math.sqrt(t),n=(e-this.radius)*.5;this.center.addScaledVector(ho,n/e),this.radius+=n}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(go.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(ho.copy(e.center).add(go)),this.expandByPoint(ho.copy(e.center).sub(go))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},vo=0,yo=new K,bo=new yi,xo=new U,So=new _a,Co=new _a,wo=new U,To=new U,Eo=new U,es=class e extends dn{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:vo++}),this.uuid=gn(),this.name=``,this.type=`BufferGeometry`,this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return this.index=Array.isArray(e)?new(en(e)?fo:uo)(e,1):e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let t=new W().getNormalMatrix(e);n.applyNormalMatrix(t),n.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(e),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return yo.makeRotationFromQuaternion(e),this.applyMatrix4(yo),this}rotateX(e){return yo.makeRotationX(e),this.applyMatrix4(yo),this}rotateY(e){return yo.makeRotationY(e),this.applyMatrix4(yo),this}rotateZ(e){return yo.makeRotationZ(e),this.applyMatrix4(yo),this}translate(e,t,n){return yo.makeTranslation(e,t,n),this.applyMatrix4(yo),this}scale(e,t,n){return yo.makeScale(e,t,n),this.applyMatrix4(yo),this}lookAt(e){return bo.lookAt(e),bo.updateMatrix(),this.applyMatrix4(bo.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(xo).negate(),this.translate(xo.x,xo.y,xo.z),this}setFromPoints(e){let t=this.getAttribute(`position`);if(t===void 0){let t=[];for(let n=0,r=e.length;n<r;n++){let r=e[n];t.push(r.x,r.y,r.z||0)}this.setAttribute(`position`,new po(t,3))}else{let n=Math.min(e.length,t.count);for(let r=0;r<n;r++){let n=e[r];t.setXYZ(r,n.x,n.y,n.z||0)}e.length>t.count&&z(`BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry.`),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new _a);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)B(`BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.`,this),this.boundingBox.set(new U(-1/0,-1/0,-1/0),new U(1/0,1/0,1/0));else{if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];So.setFromBufferAttribute(n),this.morphTargetsRelative?(To.addVectors(this.boundingBox.min,So.min),Eo.addVectors(this.boundingBox.max,So.max),this.boundingBox.expandByPoint(To),this.boundingBox.expandByPoint(Eo)):(this.boundingBox.expandByPoint(So.min),this.boundingBox.expandByPoint(So.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&B(`BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.`,this)}}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new _o);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)B(`BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.`,this),this.boundingSphere.set(new U,1/0);else if(e){let n=this.boundingSphere.center;if(So.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];Co.setFromBufferAttribute(n),this.morphTargetsRelative?(To.addVectors(So.min,Co.min),Eo.addVectors(So.max,Co.max),So.expandByPoint(To),So.expandByPoint(Eo)):(So.expandByPoint(Co.min),So.expandByPoint(Co.max))}So.getCenter(n);let r=0;for(let t=0,i=e.count;t<i;t++)wo.fromBufferAttribute(e,t),r=Math.max(r,n.distanceToSquared(wo));if(t)for(let i=0,a=t.length;i<a;i++){let a=t[i],o=this.morphTargetsRelative;for(let t=0,i=a.count;t<i;t++)wo.fromBufferAttribute(a,t),o&&(xo.fromBufferAttribute(e,t),wo.add(xo)),r=Math.max(r,n.distanceToSquared(wo))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&B(`BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.`,this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){B(`BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)`);return}let n=t.position,r=t.normal,i=t.uv,a=this.getAttribute(`tangent`);(a===void 0||a.count!==n.count)&&(a=new lo(new Float32Array(4*n.count),4),this.setAttribute(`tangent`,a));let o=[],s=[],c=new Uint8Array(n.count);for(let e=0;e<n.count;e++)o[e]=new U,s[e]=new U;let l=new U,u=new U,d=new U,f=new H,p=new H,m=new H,h=new U,g=new U;function _(e,t,r){c[e]=c[t]=c[r]=1,l.fromBufferAttribute(n,e),u.fromBufferAttribute(n,t),d.fromBufferAttribute(n,r),f.fromBufferAttribute(i,e),p.fromBufferAttribute(i,t),m.fromBufferAttribute(i,r),u.sub(l),d.sub(l),p.sub(f),m.sub(f);let a=1/(p.x*m.y-m.x*p.y);isFinite(a)&&(h.copy(u).multiplyScalar(m.y).addScaledVector(d,-p.y).multiplyScalar(a),g.copy(d).multiplyScalar(p.x).addScaledVector(u,-m.x).multiplyScalar(a),o[e].add(h),o[t].add(h),o[r].add(h),s[e].add(g),s[t].add(g),s[r].add(g))}let v=this.groups;v.length===0&&(v=[{start:0,count:e.count}]);for(let t=0,n=v.length;t<n;++t){let n=v[t],r=n.start,i=n.count;for(let t=r,n=Math.min(e.count,r+i);t<n;t+=3)_(e.getX(t+0),e.getX(t+1),e.getX(t+2))}let y=new U,b=new U,x=new U,S=new U;function C(e){x.fromBufferAttribute(r,e),S.copy(x);let t=o[e];y.copy(t),y.sub(x.multiplyScalar(x.dot(t))).normalize(),y.lengthSq()===0&&(Math.abs(S.x)<.9?y.set(1,0,0):y.set(0,1,0),y.crossVectors(S,y).normalize()),b.crossVectors(S,t);let n=b.dot(s[e])<0?-1:1;a.setXYZW(e,y.x,y.y,y.z,n)}for(let e=0,t=n.count;e<t;++e)c[e]&&C(e);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute(`position`);if(t!==void 0){let n=this.getAttribute(`normal`);if(n===void 0||n.count!==t.count)n=new lo(new Float32Array(t.count*3),3),this.setAttribute(`normal`,n);else for(let e=0,t=n.count;e<t;e++)n.setXYZ(e,0,0,0);let r=new U,i=new U,a=new U,o=new U,s=new U,c=new U,l=new U,u=new U;if(e)for(let d=0,f=e.count;d<f;d+=3){let f=e.getX(d+0),p=e.getX(d+1),m=e.getX(d+2);r.fromBufferAttribute(t,f),i.fromBufferAttribute(t,p),a.fromBufferAttribute(t,m),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),o.fromBufferAttribute(n,f),s.fromBufferAttribute(n,p),c.fromBufferAttribute(n,m),o.add(l),s.add(l),c.add(l),n.setXYZ(f,o.x,o.y,o.z),n.setXYZ(p,s.x,s.y,s.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let e=0,o=t.count;e<o;e+=3)r.fromBufferAttribute(t,e+0),i.fromBufferAttribute(t,e+1),a.fromBufferAttribute(t,e+2),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),n.setXYZ(e+0,l.x,l.y,l.z),n.setXYZ(e+1,l.x,l.y,l.z),n.setXYZ(e+2,l.x,l.y,l.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)wo.fromBufferAttribute(e,t),wo.normalize(),e.setXYZ(t,wo.x,wo.y,wo.z)}toNonIndexed(){function t(e,t){let n=e.array,r=e.itemSize,i=e.normalized,a=new n.constructor(t.length*r),o=0,s=0;for(let i=0,c=t.length;i<c;i++){o=e.isInterleavedBufferAttribute?t[i]*e.data.stride+e.offset:t[i]*r;for(let e=0;e<r;e++)a[s++]=n[o++]}return new lo(a,r,i)}if(this.index===null)return z(`BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed.`),this;let n=new e,r=this.index.array,i=this.attributes;for(let e in i){let a=t(i[e],r);n.setAttribute(e,a)}let a=this.morphAttributes;for(let e in a){let i=[],o=a[e];for(let e=0,n=o.length;e<n;e++){let n=t(o[e],r);i.push(n)}n.morphAttributes[e]=i}n.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let e=0,t=o.length;e<t;e++){let t=o[e];n.addGroup(t.start,t.count,t.materialIndex)}return n}toJSON(){let e={metadata:{version:4.7,type:`BufferGeometry`,generator:`BufferGeometry.toJSON`}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?`BufferGeometry`:this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let t=this.parameters;for(let n in t)t[n]!==void 0&&(e[n]=t[n]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let t in n){let r=n[t];e.data.attributes[t]=r.toJSON(e.data)}let r={},i=!1;for(let t in this.morphAttributes){let n=this.morphAttributes[t],a=[];for(let t=0,r=n.length;t<r;t++){let r=n[t];a.push(r.toJSON(e.data))}a.length>0&&(r[t]=a,i=!0)}i&&(e.data.morphAttributes=r,e.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let r=e.attributes;for(let e in r){let n=r[e];this.setAttribute(e,n.clone(t))}let i=e.morphAttributes;for(let e in i){let n=[],r=i[e];for(let e=0,i=r.length;e<i;e++)n.push(r[e].clone(t));this.morphAttributes[e]=n}this.morphTargetsRelative=e.morphTargetsRelative;let a=e.groups;for(let e=0,t=a.length;e<t;e++){let t=a[e];this.addGroup(t.start,t.count,t.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let s=e.boundingSphere;return s!==null&&(this.boundingSphere=s.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:`dispose`})}},ts=class{constructor(e,t){this.isInterleavedBuffer=!0,this.array=e,this.stride=t,this.count=e===void 0?0:e.length/t,this.usage=wt,this.updateRanges=[],this.version=0,this.uuid=gn()}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.array=new e.array.constructor(e.array),this.count=e.count,this.stride=e.stride,this.usage=e.usage,this}copyAt(e,t,n){e*=this.stride,n*=t.stride;for(let r=0,i=this.stride;r<i;r++)this.array[e+r]=t.array[n+r];return this}set(e,t=0){return this.array.set(e,t),this}clone(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});let t=ns(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=this.array.slice(0).buffer);let n=new this.array.constructor(e.arrayBuffers[t]),r=new this.constructor(n,this.stride);return r.setUsage(this.usage),r}onUpload(e){return this.onUploadCallback=e,this}toJSON(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});let t=ns(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=Array.from(new Uint32Array(this.array.slice(0).buffer)));let n={uuid:this.uuid,buffer:t,type:this.array.constructor.name,stride:this.stride};return n.usage=this.usage,n}};function ns(e){return e.buffer._uuid===void 0&&(e.buffer._uuid=gn()),e.byteOffset===0&&e.byteLength===e.buffer.byteLength?e.buffer._uuid:e.buffer._uuid+`:`+e.byteOffset+`:`+e.byteLength}var rs=new U,is=class e{constructor(e,t,n,r=!1){this.isInterleavedBufferAttribute=!0,this.name=``,this.data=e,this.itemSize=t,this.offset=n,this.normalized=r,this._normalizationScale=e===void 0?void 0:bn(e.array)}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(e){this.data.needsUpdate=e}applyMatrix4(e){for(let t=0,n=this.data.count;t<n;t++)rs.fromBufferAttribute(this,t),rs.applyMatrix4(e),this.setXYZ(t,rs.x,rs.y,rs.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)rs.fromBufferAttribute(this,t),rs.applyNormalMatrix(e),this.setXYZ(t,rs.x,rs.y,rs.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)rs.fromBufferAttribute(this,t),rs.transformDirection(e),this.setXYZ(t,rs.x,rs.y,rs.z);return this}getComponent(e,t){let n=this.array[e*this.data.stride+this.offset+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.data.array[e*this.data.stride+this.offset+t]=n,this}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset]=t,this}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+1]=t,this}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+2]=t,this}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+3]=t,this}getX(e){let t=this.data.array[e*this.data.stride+this.offset];return this.normalized&&(t=this._denormalize(t)),t}getY(e){let t=this.data.array[e*this.data.stride+this.offset+1];return this.normalized&&(t=this._denormalize(t)),t}getZ(e){let t=this.data.array[e*this.data.stride+this.offset+2];return this.normalized&&(t=this._denormalize(t)),t}getW(e){let t=this.data.array[e*this.data.stride+this.offset+3];return this.normalized&&(t=this._denormalize(t)),t}setXY(e,t,n){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.data.array[e+0]=t,this.data.array[e+1]=n,this}setXYZ(e,t,n,r){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=r,this}setXYZW(e,t,n,r,i){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r),i=this._normalize(i)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=r,this.data.array[e+3]=i,this}clone(t){if(t===void 0){on(`InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.`);let e=[];for(let t=0;t<this.count;t++){let n=t*this.data.stride+this.offset;for(let t=0;t<this.itemSize;t++)e.push(this.data.array[n+t])}return new lo(new this.array.constructor(e),this.itemSize,this.normalized)}return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.clone(t)),new e(t.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(e){if(e===void 0){on(`InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.`);let e=[];for(let t=0;t<this.count;t++){let n=t*this.data.stride+this.offset;for(let t=0;t<this.itemSize;t++)e.push(this.data.array[n+t])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:e,normalized:this.normalized}}return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.toJSON(e)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}_denormalize(e){let t=this._normalizationScale;return t===void 0?xn(e,this.data.array):Math.max(e/t,-1)}_normalize(e){let t=this._normalizationScale;return t===void 0?Sn(e,this.data.array):Math.round(e*t)}},as=new U,os=new U,ss=new W,cs=class{constructor(e=new U(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,r){return this.normal.set(e,t,n),this.constant=r,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let r=as.subVectors(n,t).cross(os.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(r,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let r=e.delta(as),i=this.normal.dot(r);if(i===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let a=-(e.start.dot(this.normal)+this.constant)/i;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(r,a)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||ss.getNormalMatrix(e),r=this.coplanarPoint(as).applyMatrix4(e),i=this.normal.applyMatrix3(n).normalize();return this.constant=-r.dot(i),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},ls=0,us=class extends dn{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:ls++}),this.uuid=gn(),this.name=``,this.type=`Material`,this.blending=1,this.side=0,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new q(0,0,0),this.blendAlpha=0,this.depthFunc=3,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=519,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Ct,this.stencilZFail=Ct,this.stencilZPass=Ct,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){z(`Material: parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?z(`Material: '${t}' is not a property of THREE.${this.type}.`):r&&r.isColor?r.set(n):r&&r.isVector2&&n&&n.isVector2||r&&r.isEuler&&n&&n.isEuler||r&&r.isVector3&&n&&n.isVector3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:`Material`,generator:`Material.toJSON`}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(e=>e.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function r(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}if(t){let t=r(e.textures),i=r(e.images);t.length>0&&(n.textures=t),i.length>0&&(n.images=i)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new q().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance===null?1/0:e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(e=>new cs().fromJSON(e))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(this.vertexColors=typeof e.vertexColors==`number`?e.vertexColors>0:e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let t=e.normalScale;Array.isArray(t)===!1&&(t=[t,t]),this.normalScale=new H().fromArray(t)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new H().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let e=t.length;n=Array(e);for(let r=0;r!==e;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:`dispose`})}set needsUpdate(e){e===!0&&this.version++}},ds=new U,fs=new U,ps=new U,ms=new U,hs=class{constructor(e=new U,t=new U(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,ds)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=ds.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(ds.copy(this.origin).addScaledVector(this.direction,t),ds.distanceToSquared(e))}distanceSqToSegment(e,t,n,r){fs.copy(e).add(t).multiplyScalar(.5),ps.copy(t).sub(e).normalize(),ms.copy(this.origin).sub(fs);let i=e.distanceTo(t)*.5,a=-this.direction.dot(ps),o=ms.dot(this.direction),s=-ms.dot(ps),c=ms.lengthSq(),l=Math.abs(1-a*a),u,d,f,p;if(l>0){if(u=a*s-o,d=a*o-s,p=i*l,u>=0){if(d>=-p){if(d<=p){let e=1/l;u*=e,d*=e,f=u*(u+a*d+2*o)+d*(a*u+d+2*s)+c}else d=i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d=-i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d<=-p?(u=Math.max(0,-(-a*i+o)),d=u>0?-i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c):d<=p?(u=0,d=Math.min(Math.max(-i,-s),i),f=d*(d+2*s)+c):(u=Math.max(0,-(a*i+o)),d=u>0?i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c)}else d=a>0?-i:i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),r&&r.copy(fs).addScaledVector(ps,d),f}intersectSphere(e,t){if(e.radius<0)return null;ds.subVectors(e.center,this.origin);let n=ds.dot(this.direction),r=ds.dot(ds)-n*n,i=e.radius*e.radius;if(r>i)return null;let a=Math.sqrt(i-r),o=n-a,s=n+a;return s<0?null:o<0?this.at(s,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,r,i,a,o,s,c=1/this.direction.x,l=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,r=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,r=(e.min.x-d.x)*c),l>=0?(i=(e.min.y-d.y)*l,a=(e.max.y-d.y)*l):(i=(e.max.y-d.y)*l,a=(e.min.y-d.y)*l),n>a||i>r||((i>n||isNaN(n))&&(n=i),(a<r||isNaN(r))&&(r=a),u>=0?(o=(e.min.z-d.z)*u,s=(e.max.z-d.z)*u):(o=(e.max.z-d.z)*u,s=(e.min.z-d.z)*u),n>s||o>r)||((o>n||n!==n)&&(n=o),(s<r||r!==r)&&(r=s),r<0)?null:this.at(n>=0?n:r,t)}intersectsBox(e){return this.intersectBox(e,ds)!==null}intersectTriangle(e,t,n,r,i){let a=this.origin,o=this.direction,s=o.x,c=o.y,l=o.z,u=e.x-a.x,d=e.y-a.y,f=e.z-a.z,p=t.x-a.x,m=t.y-a.y,h=t.z-a.z,g=n.x-a.x,_=n.y-a.y,v=n.z-a.z,y=Math.abs(s),b=Math.abs(c),x=Math.abs(l),S,C,w,T,E,D,O,k,A,j,M,N;if(y>=b&&y>=x?(w=s,D=u,A=p,N=g,s>=0?(S=c,C=l,T=d,E=f,O=m,k=h,j=_,M=v):(S=l,C=c,T=f,E=d,O=h,k=m,j=v,M=_)):b>=x?(w=c,D=d,A=m,N=_,c>=0?(S=l,C=s,T=f,E=u,O=h,k=p,j=v,M=g):(S=s,C=l,T=u,E=f,O=p,k=h,j=g,M=v)):(w=l,D=f,A=h,N=v,l>=0?(S=s,C=c,T=u,E=d,O=p,k=m,j=g,M=_):(S=c,C=s,T=d,E=u,O=m,k=p,j=_,M=g)),w===0)return null;let ee=S/w,P=C/w,te=1/w,ne=T-ee*D,re=E-P*D,ie=O-ee*A,ae=k-P*A,oe=j-ee*N,se=M-P*N,ce=oe*ae-se*ie,le=ne*se-re*oe,ue=ie*re-ae*ne;if(r){if(ce<0||le<0||ue<0)return null}else if((ce<0||le<0||ue<0)&&(ce>0||le>0||ue>0))return null;let de=ce+le+ue;if(de===0)return null;let fe=te*(ce*D+le*A+ue*N);return(de>0?fe<0:fe>0)?null:this.at(fe/de,i)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},gs=class extends us{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type=`MeshBasicMaterial`,this.color=new q(0xffffff),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new ei,this.combine=0,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},_s=new K,vs=new hs,ys=new _o,bs=new U,xs=new U,Ss=new U,Cs=new U,ws=new U,Ts=new U,Es=new U,ec=new H,tc=new H,nc=new H,rc=new G,ic=new G,ac=new U,oc=new U,sc=class extends yi{constructor(e=new es,t=new gs){super(),this.isMesh=!0,this.type=`Mesh`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this.count=e.count,this}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}getVertexPosition(e,t){return this.getVertexAttribute(`position`,e,t)}getVertexAttribute(e,t,n){let r=this.geometry,i=r.attributes[e],a=r.morphAttributes[e],o=r.morphTargetsRelative;n.fromBufferAttribute(i,t);let s=this.morphTargetInfluences;if(a&&s){ic.setScalar(0);for(let e=0,r=a.length;e<r;e++){let r=s[e];r!==0&&(rc.fromBufferAttribute(a[e],t),o?ic.addScaledVector(rc,r):ic.addScaledVector(rc.sub(n),r))}n.add(ic)}return n}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.material,i=this.matrixWorld;r!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),ys.copy(n.boundingSphere),ys.applyMatrix4(i),vs.copy(e.ray).recast(e.near),ys.containsPoint(vs.origin)===!1&&(vs.intersectSphere(ys,bs)===null||vs.origin.distanceToSquared(bs)>(e.far-e.near)**2)||(_s.copy(i).invert(),vs.copy(e.ray).applyMatrix4(_s),(n.boundingBox===null||vs.intersectsBox(n.boundingBox)!==!1)&&this._computeIntersections(e,t,vs)))}_computeIntersections(e,t,n){let r,i=this.geometry,a=this.material,o=i.index,s=i.attributes.position,c=i.attributes.uv,l=i.attributes.uv1,u=i.attributes.normal,d=i.groups,f=i.drawRange;if(o!==null){if(Array.isArray(a))for(let i=0,s=d.length;i<s;i++){let s=d[i],p=a[s.materialIndex],m=Math.max(s.start,f.start),h=Math.min(o.count,Math.min(s.start+s.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=o.getX(i),d=o.getX(i+1),f=o.getX(i+2);(r=lc(this,p,e,n,c,l,u,a,d,f))&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=s.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),s=Math.min(o.count,f.start+f.count);for(let d=i,f=s;d<f;d+=3){let i=o.getX(d),s=o.getX(d+1),f=o.getX(d+2);(r=lc(this,a,e,n,c,l,u,i,s,f))&&(r.faceIndex=Math.floor(d/3),t.push(r))}}}else if(s!==void 0){if(Array.isArray(a))for(let i=0,o=d.length;i<o;i++){let o=d[i],p=a[o.materialIndex],m=Math.max(o.start,f.start),h=Math.min(s.count,Math.min(o.start+o.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=i,s=i+1,d=i+2;(r=lc(this,p,e,n,c,l,u,a,s,d))&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=o.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),o=Math.min(s.count,f.start+f.count);for(let s=i,d=o;s<d;s+=3){let i=s,o=s+1,d=s+2;(r=lc(this,a,e,n,c,l,u,i,o,d))&&(r.faceIndex=Math.floor(s/3),t.push(r))}}}}};function cc(e,t,n,r,i,a,o,s){if((t.side===1?r.intersectTriangle(o,a,i,!0,s):r.intersectTriangle(i,a,o,t.side===0,s))===null)return null;oc.copy(s),oc.applyMatrix4(e.matrixWorld);let c=n.ray.origin.distanceTo(oc);return c<n.near||c>n.far?null:{distance:c,point:oc.clone(),object:e}}function lc(e,t,n,r,i,a,o,s,c,l){e.getVertexAttribute(`position`,s,xs),e.getVertexAttribute(`position`,c,Ss),e.getVertexAttribute(`position`,l,Cs);let u=cc(e,t,n,r,xs,Ss,Cs,ac);if(u){let t=new U;ga.getBarycoord(ac,xs,Ss,Cs,t),i&&(e.getVertexAttribute(`uv`,s,ec),e.getVertexAttribute(`uv`,c,tc),e.getVertexAttribute(`uv`,l,nc),u.uv=new H().addScaledVector(ec,t.x).addScaledVector(tc,t.y).addScaledVector(nc,t.z)),a&&(e.getVertexAttribute(`uv1`,s,ec),e.getVertexAttribute(`uv1`,c,tc),e.getVertexAttribute(`uv1`,l,nc),u.uv1=new H().addScaledVector(ec,t.x).addScaledVector(tc,t.y).addScaledVector(nc,t.z)),o&&(e.getVertexAttribute(`normal`,s,ws),e.getVertexAttribute(`normal`,c,Ts),e.getVertexAttribute(`normal`,l,Es),u.normal=new U().addScaledVector(ws,t.x).addScaledVector(Ts,t.y).addScaledVector(Es,t.z),u.normal.dot(r.direction)>0&&u.normal.multiplyScalar(-1));let n={a:s,b:c,c:l,normal:new U,materialIndex:0};ga.getNormal(xs,Ss,Cs,n.normal),u.face=n,u.barycoord=t}return u}var uc=new G,dc=new G,fc=new G,pc=new G,mc=new G,hc=new U,gc=new _o,_c=new K,vc=new hs,yc=class extends sc{constructor(e,t){super(e,t),this.isSkinnedMesh=!0,this.type=`SkinnedMesh`,this.bindMode=s,this.bindMatrix=new K,this.bindMatrixInverse=new K,this.boundingBox=null,this.boundingSphere=null}computeBoundingBox(){let e=this.geometry;this.boundingBox===null&&(this.boundingBox=new _a),this.boundingBox.makeEmpty();let t=e.getAttribute(`position`);for(let e=0;e<t.count;e++)this.getVertexPosition(e,hc),this.boundingBox.expandByPoint(hc)}computeBoundingSphere(){let e=this.geometry;this.boundingSphere===null&&(this.boundingSphere=new _o),this.boundingSphere.makeEmpty();let t=e.getAttribute(`position`);for(let e=0;e<t.count;e++)this.getVertexPosition(e,hc),this.boundingSphere.expandByPoint(hc)}copy(e,t){return super.copy(e,t),this.bindMode=e.bindMode,this.bindMatrix.copy(e.bindMatrix),this.bindMatrixInverse.copy(e.bindMatrixInverse),this.skeleton=e.skeleton,this.boundingBox=e.boundingBox===null?null:e.boundingBox.clone(),this.boundingSphere=e.boundingSphere===null?null:e.boundingSphere.clone(),this}raycast(e,t){let n=this.material,r=this.matrixWorld;n!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),gc.copy(this.boundingSphere),gc.applyMatrix4(r),e.ray.intersectsSphere(gc)!==!1&&(_c.copy(r).invert(),vc.copy(e.ray).applyMatrix4(_c),this.boundingBox===null||vc.intersectsBox(this.boundingBox)!==!1)&&this._computeIntersections(e,t,vc))}getVertexAttribute(e,t,n){return super.getVertexAttribute(e,t,n),e===`position`?this.applyBoneTransform(t,n):(e===`normal`||e===`tangent`)&&(mc.set(n.x,n.y,n.z,0),this.applyBoneTransform(t,mc),n.x=mc.x,n.y=mc.y,n.z=mc.z),n}bind(e,t){this.skeleton=e,t===void 0&&(this.updateMatrixWorld(!0),this.skeleton.calculateInverses(),t=this.matrixWorld),this.bindMatrix.copy(t),this.bindMatrixInverse.copy(t).invert()}pose(){this.skeleton.pose()}normalizeSkinWeights(){let e=new G,t=this.geometry.attributes.skinWeight;for(let n=0,r=t.count;n<r;n++){e.fromBufferAttribute(t,n);let r=1/e.manhattanLength();r===1/0?e.set(1,0,0,0):e.multiplyScalar(r),t.setXYZW(n,e.x,e.y,e.z,e.w)}}updateMatrixWorld(e){super.updateMatrixWorld(e),this.bindMode===`attached`?this.bindMatrixInverse.copy(this.matrixWorld).invert():this.bindMode===`detached`?this.bindMatrixInverse.copy(this.bindMatrix).invert():z(`SkinnedMesh: Unrecognized bindMode: `+this.bindMode)}applyBoneTransform(e,t){let n=this.skeleton,r=this.geometry;dc.fromBufferAttribute(r.attributes.skinIndex,e),fc.fromBufferAttribute(r.attributes.skinWeight,e),t.isVector4?(uc.copy(t),t.set(0,0,0,0)):(uc.set(t.x,t.y,t.z,1),t.set(0,0,0)),uc.applyMatrix4(this.bindMatrix);for(let e=0;e<4;e++){let r=fc.getComponent(e);if(r!==0){let i=dc.getComponent(e);pc.copy(uc).applyMatrix4(n.boneInverses[i]).applyMatrix4(n.bones[i].matrixWorld),t.addScaledVector(pc,r)}}return t.isVector4&&(t.w=uc.w),t.applyMatrix4(this.bindMatrixInverse)}},bc=class extends yi{constructor(){super(),this.isBone=!0,this.type=`Bone`}},xc=class extends pr{constructor(e=null,t=1,n=1,r,i,a,o,s,c=d,l=d,u,f){super(null,a,o,s,c,l,r,i,u,f),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},Sc=new K,Cc=new K,wc=class e{constructor(e=[],t=[]){this.uuid=gn(),this.bones=e.slice(0),this.boneInverses=t,this.boneMatrices=null,this.previousBoneMatrices=null,this.boneTexture=null,this.previousBoneTexture=null,this.init()}init(){let e=this.bones,t=this.boneInverses;if(this.boneMatrices=new Float32Array(e.length*16),t.length===0)this.calculateInverses();else if(e.length!==t.length){z(`Skeleton: Number of inverse bone matrices does not match amount of bones.`),this.boneInverses=[];for(let e=0,t=this.bones.length;e<t;e++)this.boneInverses.push(new K)}}calculateInverses(){this.boneInverses.length=0;for(let e=0,t=this.bones.length;e<t;e++){let t=new K;this.bones[e]&&t.copy(this.bones[e].matrixWorld).invert(),this.boneInverses.push(t)}}pose(){for(let e=0,t=this.bones.length;e<t;e++){let t=this.bones[e];t&&t.matrixWorld.copy(this.boneInverses[e]).invert()}for(let e=0,t=this.bones.length;e<t;e++){let t=this.bones[e];t&&(t.parent&&t.parent.isBone?(t.matrix.copy(t.parent.matrixWorld).invert(),t.matrix.multiply(t.matrixWorld)):t.matrix.copy(t.matrixWorld),t.matrix.decompose(t.position,t.quaternion,t.scale))}}update(){let e=this.bones,t=this.boneInverses,n=this.boneMatrices,r=this.boneTexture;for(let r=0,i=e.length;r<i;r++){let i=e[r]?e[r].matrixWorld:Cc;Sc.multiplyMatrices(i,t[r]),Sc.toArray(n,r*16)}r!==null&&(r.needsUpdate=!0)}clone(){return new e(this.bones,this.boneInverses)}computeBoneTexture(){let e=Math.sqrt(this.bones.length*4);e=Math.ceil(e/4)*4,e=Math.max(e,4);let t=new Float32Array(e*e*4);t.set(this.boneMatrices);let n=new xc(t,e,e,M,C);return n.needsUpdate=!0,this.boneMatrices=t,this.boneTexture=n,this}getBoneByName(e){for(let t=0,n=this.bones.length;t<n;t++){let n=this.bones[t];if(n.name===e)return n}}dispose(){this.boneTexture!==null&&(this.boneTexture.dispose(),this.boneTexture=null),this.previousBoneTexture!==null&&(this.previousBoneTexture.dispose(),this.previousBoneTexture=null)}fromJSON(e,t){this.uuid=e.uuid;for(let n=0,r=e.bones.length;n<r;n++){let r=e.bones[n],i=t[r];i===void 0&&(z(`Skeleton: No bone found with UUID:`,r),i=new bc),this.bones.push(i),this.boneInverses.push(new K().fromArray(e.boneInverses[n]))}return this.init(),this}toJSON(){let e={metadata:{version:4.7,type:`Skeleton`,generator:`Skeleton.toJSON`},bones:[],boneInverses:[]};e.uuid=this.uuid;let t=this.bones,n=this.boneInverses;for(let r=0,i=t.length;r<i;r++){let i=t[r];e.bones.push(i.uuid);let a=n[r];e.boneInverses.push(a.toArray())}return e}},Tc=class extends lo{constructor(e,t,n,r=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=r}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},Ec=new K,el=new K,tl=[],nl=new _a,rl=new K,il=new sc,al=new _o,ol=class extends sc{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new Tc(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.previousMorphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let e=0;e<n;e++)this.setMatrixAt(e,rl)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new _a),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,Ec),nl.copy(e.boundingBox).applyMatrix4(Ec),this.boundingBox.union(nl)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new _o),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,Ec),al.copy(e.boundingSphere).applyMatrix4(Ec),this.boundingSphere.union(al)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),this.morphTexture=e.morphTexture===null?null:e.morphTexture.clone(),this.instanceColor=e.instanceColor===null?null:e.instanceColor.clone(),this.count=e.count,this.boundingBox=e.boundingBox===null?null:e.boundingBox.clone(),this.boundingSphere=e.boundingSphere===null?null:e.boundingSphere.clone(),this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){let n=t.morphTargetInfluences,r=this.morphTexture.source.data.data,i=e*(n.length+1)+1;for(let e=0;e<n.length;e++)n[e]=r[i+e]}raycast(e,t){let n=this.matrixWorld,r=this.count;if(il.geometry=this.geometry,il.material=this.material,il.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),al.copy(this.boundingSphere),al.applyMatrix4(n),e.ray.intersectsSphere(al)!==!1))for(let i=0;i<r;i++){this.getMatrixAt(i,Ec),el.multiplyMatrices(n,Ec),il.matrixWorld=el,il.raycast(e,tl);for(let e=0,n=tl.length;e<n;e++){let n=tl[e];n.instanceId=i,n.object=this,t.push(n)}tl.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new Tc(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,e*16),this}setMorphAt(e,t){let n=t.morphTargetInfluences,r=n.length+1;this.morphTexture===null&&(this.morphTexture=new xc(new Float32Array(r*this.count),r,this.count,P,C));let i=this.morphTexture.source.data.data,a=0;for(let e=0;e<n.length;e++)a+=n[e];let o=this.geometry.morphTargetsRelative?1:1-a,s=r*e;return i[s]=o,i.set(n,s+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null),this.previousMorphTexture!==null&&(this.previousMorphTexture.dispose(),this.previousMorphTexture=null)}},sl=new _o,cl=new H(.5,.5),ll=new U,ul=class{constructor(e=new cs,t=new cs,n=new cs,r=new cs,i=new cs,a=new cs){this.planes=[e,t,n,r,i,a]}set(e,t,n,r,i,a){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(n),o[3].copy(r),o[4].copy(i),o[5].copy(a),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=Et,n=!1){let r=this.planes,i=e.elements,a=i[0],o=i[1],s=i[2],c=i[3],l=i[4],u=i[5],d=i[6],f=i[7],p=i[8],m=i[9],h=i[10],g=i[11],_=i[12],v=i[13],y=i[14],b=i[15];if(r[0].setComponents(c-a,f-l,g-p,b-_).normalize(),r[1].setComponents(c+a,f+l,g+p,b+_).normalize(),r[2].setComponents(c+o,f+u,g+m,b+v).normalize(),r[3].setComponents(c-o,f-u,g-m,b-v).normalize(),n)r[4].setComponents(s,d,h,y).normalize(),r[5].setComponents(c-s,f-d,g-h,b-y).normalize();else if(r[4].setComponents(c-s,f-d,g-h,b-y).normalize(),t===2e3)r[5].setComponents(c+s,f+d,g+h,b+y).normalize();else if(t===2001)r[5].setComponents(s,d,h,y).normalize();else throw Error(`THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: `+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),sl.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),sl.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(sl)}intersectsSprite(e){return sl.center.set(0,0,0),sl.radius=.7071067811865476+cl.distanceTo(e.center),sl.applyMatrix4(e.matrixWorld),this.intersectsSphere(sl)}intersectsSphere(e){let t=this.planes,n=e.center,r=-e.radius;for(let e=0;e<6;e++)if(t[e].distanceToPoint(n)<r)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let r=t[n];if(ll.x=r.normal.x>0?e.max.x:e.min.x,ll.y=r.normal.y>0?e.max.y:e.min.y,ll.z=r.normal.z>0?e.max.z:e.min.z,r.distanceToPoint(ll)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},dl=new K,fl=class e{constructor(){this.coordinateSystem=Et,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,n=this._frustums;for(let e=0;e<t.length;e++){let r=t[e];dl.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[e]===void 0&&(n[e]=new ul),n[e].setFromProjectionMatrix(dl,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,n=e._frustums;for(let r=0;r<e._count;r++)t[r]===void 0&&(t[r]=new ul),t[r].copy(n[r]);return this._count=e._count,this}clone(){return new e().copy(this)}},pl=class extends us{constructor(e){super(),this.isLineBasicMaterial=!0,this.type=`LineBasicMaterial`,this.color=new q(0xffffff),this.map=null,this.linewidth=1,this.linecap=`round`,this.linejoin=`round`,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.linewidth=e.linewidth,this.linecap=e.linecap,this.linejoin=e.linejoin,this.fog=e.fog,this}},ml=new U,hl=new U,gl=new K,_l=new hs,vl=new _o,yl=new U,bl=new U,xl=class extends yi{constructor(e=new es,t=new pl){super(),this.isLine=!0,this.type=`Line`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[0];for(let e=1,r=t.count;e<r;e++)ml.fromBufferAttribute(t,e-1),hl.fromBufferAttribute(t,e),n[e]=n[e-1],n[e]+=ml.distanceTo(hl);e.setAttribute(`lineDistance`,new po(n,1))}else z(`Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.`);return this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.matrixWorld,i=e.params.Line.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),vl.copy(n.boundingSphere),vl.applyMatrix4(r),vl.radius+=i,e.ray.intersectsSphere(vl)===!1)return;gl.copy(r).invert(),_l.copy(e.ray).applyMatrix4(gl);let o=i/r.getMaxScaleOnAxis(),s=o*o,c=this.isLineSegments?2:1,l=n.index,u=n.attributes.position;if(l!==null){let n=Math.max(0,a.start),r=Math.min(l.count,a.start+a.count);for(let i=n,a=r-1;i<a;i+=c){let n=l.getX(i),r=l.getX(i+1),a=Sl(this,e,_l,s,n,r,i);a&&t.push(a)}if(this.isLineLoop){let i=l.getX(r-1),a=l.getX(n),o=Sl(this,e,_l,s,i,a,r-1);o&&t.push(o)}}else{let n=Math.max(0,a.start),r=Math.min(u.count,a.start+a.count);for(let i=n,a=r-1;i<a;i+=c){let n=Sl(this,e,_l,s,i,i+1,i);n&&t.push(n)}if(this.isLineLoop){let i=Sl(this,e,_l,s,r-1,n,r-1);i&&t.push(i)}}}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}};function Sl(e,t,n,r,i,a,o){let s=e.geometry.attributes.position;if(ml.fromBufferAttribute(s,i),hl.fromBufferAttribute(s,a),n.distanceSqToSegment(ml,hl,yl,bl)>r)return;yl.applyMatrix4(e.matrixWorld);let c=t.ray.origin.distanceTo(yl);if(!(c<t.near||c>t.far))return{distance:c,point:bl.clone().applyMatrix4(e.matrixWorld),index:o,face:null,faceIndex:null,barycoord:null,object:e}}var Cl=new U,wl=new U,Tl=class extends xl{constructor(e,t){super(e,t),this.isLineSegments=!0,this.type=`LineSegments`}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[];for(let e=0,r=t.count;e<r;e+=2)Cl.fromBufferAttribute(t,e),wl.fromBufferAttribute(t,e+1),n[e]=e===0?0:n[e-1],n[e+1]=n[e]+Cl.distanceTo(wl);e.setAttribute(`lineDistance`,new po(n,1))}else z(`LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.`);return this}},El=class extends xl{constructor(e,t){super(e,t),this.isLineLoop=!0,this.type=`LineLoop`}},eu=class extends us{constructor(e){super(),this.isPointsMaterial=!0,this.type=`PointsMaterial`,this.color=new q(0xffffff),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.size=e.size,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},tu=new K,nu=new hs,ru=new _o,iu=new U,au=class extends yi{constructor(e=new es,t=new eu){super(),this.isPoints=!0,this.type=`Points`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.matrixWorld,i=e.params.Points.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),ru.copy(n.boundingSphere),ru.applyMatrix4(r),ru.radius+=i,e.ray.intersectsSphere(ru)===!1)return;tu.copy(r).invert(),nu.copy(e.ray).applyMatrix4(tu);let o=i/r.getMaxScaleOnAxis(),s=o*o,c=n.index,l=n.attributes.position;if(c!==null){let n=Math.max(0,a.start),i=Math.min(c.count,a.start+a.count);for(let a=n,o=i;a<o;a++){let n=c.getX(a);iu.fromBufferAttribute(l,n),ou(iu,n,s,r,e,t,this)}}else{let n=Math.max(0,a.start),i=Math.min(l.count,a.start+a.count);for(let a=n,o=i;a<o;a++)iu.fromBufferAttribute(l,a),ou(iu,a,s,r,e,t,this)}}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}};function ou(e,t,n,r,i,a,o){let s=nu.distanceSqToPoint(e);if(s<n){let n=new U;nu.closestPointToPoint(e,n),n.applyMatrix4(r);let c=i.ray.origin.distanceTo(n);if(c<i.near||c>i.far)return;a.push({distance:c,distanceToRay:Math.sqrt(s),point:n,index:t,face:null,faceIndex:null,barycoord:null,object:o})}}var su=class extends pr{constructor(e=[],t=301,n,r,i,a,o,s,c,l){super(e,t,n,r,i,a,o,s,c,l),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},cu=class extends pr{constructor(e,t,n,r,i,a,o,s,c){super(e,t,n,r,i,a,o,s,c),this.isCanvasTexture=!0,this.needsUpdate=!0}},lu=class extends pr{constructor(e,t,n=S,r,i,a,o=d,s=d,c,l=N,u=1){if(l!==1026&&l!==1027)throw Error(`THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat`);super({width:e,height:t,depth:u},r,i,a,o,s,l,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new lr(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},uu=class extends lu{constructor(e,t=S,n=301,r,i,a=d,o=d,s,c=N){let l={width:e,height:e,depth:1},u=[l,l,l,l,l,l];super(e,e,t,n,r,i,a,o,s,c),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},du=class extends pr{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},fu=class e extends es{constructor(e=1,t=1,n=1,r=1,i=1,a=1){super(),this.type=`BoxGeometry`,this.parameters={width:e,height:t,depth:n,widthSegments:r,heightSegments:i,depthSegments:a};let o=this;r=Math.floor(r),i=Math.floor(i),a=Math.floor(a);let s=[],c=[],l=[],u=[],d=0,f=0;p(`z`,`y`,`x`,-1,-1,n,t,e,a,i,0),p(`z`,`y`,`x`,1,-1,n,t,-e,a,i,1),p(`x`,`z`,`y`,1,1,e,n,t,r,a,2),p(`x`,`z`,`y`,1,-1,e,n,-t,r,a,3),p(`x`,`y`,`z`,1,-1,e,t,n,r,i,4),p(`x`,`y`,`z`,-1,-1,e,t,-n,r,i,5),this.setIndex(s),this.setAttribute(`position`,new po(c,3)),this.setAttribute(`normal`,new po(l,3)),this.setAttribute(`uv`,new po(u,2));function p(e,t,n,r,i,a,p,m,h,g,_){let v=a/h,y=p/g,b=a/2,x=p/2,S=m/2,C=h+1,w=g+1,T=0,E=0,D=new U;for(let a=0;a<w;a++){let o=a*y-x;for(let s=0;s<C;s++)D[e]=(s*v-b)*r,D[t]=o*i,D[n]=S,c.push(D.x,D.y,D.z),D[e]=0,D[t]=0,D[n]=m>0?1:-1,l.push(D.x,D.y,D.z),u.push(s/h),u.push(1-a/g),T+=1}for(let e=0;e<g;e++)for(let t=0;t<h;t++){let n=d+t+C*e,r=d+t+C*(e+1),i=d+(t+1)+C*(e+1),a=d+(t+1)+C*e;s.push(n,r,a),s.push(r,i,a),E+=6}o.addGroup(f,E,_),f+=E,d+=T}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}},pu=class e extends es{constructor(e=1,t=32,n=0,r=Math.PI*2){super(),this.type=`CircleGeometry`,this.parameters={radius:e,segments:t,thetaStart:n,thetaLength:r},t=Math.max(3,t);let i=[],a=[],o=[],s=[],c=new U,l=new H;a.push(0,0,0),o.push(0,0,1),s.push(.5,.5);for(let i=0,u=3;i<=t;i++,u+=3){let d=n+i/t*r;c.x=e*Math.cos(d),c.y=e*Math.sin(d),a.push(c.x,c.y,c.z),o.push(0,0,1),l.x=(a[u]/e+1)/2,l.y=(a[u+1]/e+1)/2,s.push(l.x,l.y)}for(let e=1;e<=t;e++)i.push(e,e+1,0);this.setIndex(i),this.setAttribute(`position`,new po(a,3)),this.setAttribute(`normal`,new po(o,3)),this.setAttribute(`uv`,new po(s,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.segments,t.thetaStart,t.thetaLength)}},mu=class e extends es{constructor(e=[],t=[],n=1,r=0){super(),this.type=`PolyhedronGeometry`,this.parameters={vertices:e,indices:t,radius:n,detail:r};let i=[],a=[];(function(e){let n=new U,r=new U,i=new U;for(let a=0;a<t.length;a+=3)l(t[a+0],n),l(t[a+1],r),l(t[a+2],i),o(n,r,i,e)})(r),function(e){let t=new U;for(let n=0;n<i.length;n+=3)t.x=i[n+0],t.y=i[n+1],t.z=i[n+2],t.normalize().multiplyScalar(e),i[n+0]=t.x,i[n+1]=t.y,i[n+2]=t.z}(n),function(){let e=new U;for(let t=0;t<i.length;t+=3){e.x=i[t+0],e.y=i[t+1],e.z=i[t+2];let n=f(e)/2/Math.PI+.5,r=p(e)/Math.PI+.5;a.push(n,1-r)}u(),s()}(),this.setAttribute(`position`,new po(i,3)),this.setAttribute(`normal`,new po(i.slice(),3)),this.setAttribute(`uv`,new po(a,2)),r===0?this.computeVertexNormals():this.normalizeNormals();function o(e,t,n,r){let i=r+1,a=[];for(let r=0;r<=i;r++){a[r]=[];let o=e.clone().lerp(n,r/i),s=t.clone().lerp(n,r/i),c=i-r;for(let e=0;e<=c;e++)e===0&&r===i?a[r][e]=o:a[r][e]=o.clone().lerp(s,e/c)}for(let e=0;e<i;e++)for(let t=0;t<2*(i-e)-1;t++){let n=Math.floor(t/2);t%2==0?(c(a[e][n+1]),c(a[e+1][n]),c(a[e][n])):(c(a[e][n+1]),c(a[e+1][n+1]),c(a[e+1][n]))}}function s(){for(let e=0;e<a.length;e+=6){let t=a[e+0],n=a[e+2],r=a[e+4];Math.max(t,n,r)>.9&&Math.min(t,n,r)<.1&&(t<.2&&(a[e+0]+=1),n<.2&&(a[e+2]+=1),r<.2&&(a[e+4]+=1))}}function c(e){i.push(e.x,e.y,e.z)}function l(t,n){let r=t*3;n.x=e[r+0],n.y=e[r+1],n.z=e[r+2]}function u(){let e=new U,t=new U,n=new U,r=new U,o=new H,s=new H,c=new H;for(let l=0,u=0;l<i.length;l+=9,u+=6){e.set(i[l+0],i[l+1],i[l+2]),t.set(i[l+3],i[l+4],i[l+5]),n.set(i[l+6],i[l+7],i[l+8]),o.set(a[u+0],a[u+1]),s.set(a[u+2],a[u+3]),c.set(a[u+4],a[u+5]),r.copy(e).add(t).add(n).divideScalar(3);let p=f(r);d(o,u+0,e,p),d(s,u+2,t,p),d(c,u+4,n,p)}}function d(e,t,n,r){r<0&&e.x===1&&(a[t]=e.x-1),n.x===0&&n.z===0&&(a[t]=r/2/Math.PI+.5)}function f(e){return Math.atan2(e.z,-e.x)}function p(e){return Math.atan2(-e.y,Math.sqrt(e.x*e.x+e.z*e.z))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.vertices,t.indices,t.radius,t.detail)}},hu=class{constructor(){this.type=`Curve`,this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){z(`Curve: .getPoint() not implemented.`)}getPointAt(e,t){let n=this.getUtoTmapping(e);return this.getPoint(n,t)}getPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return t}getSpacedPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPointAt(n/e));return t}getLength(){let e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let t=[],n,r=this.getPoint(0),i=0;t.push(0);for(let a=1;a<=e;a++)n=this.getPoint(a/e),i+=n.distanceTo(r),t.push(i),r=n;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){let n=this.getLengths(),r=0,i=n.length,a;a=t||e*n[i-1];let o=0,s=i-1,c;for(;o<=s;)if(r=Math.floor(o+(s-o)/2),(c=n[r]-a)<0)o=r+1;else if(c>0)s=r-1;else{s=r;break}if(r=s,n[r]===a)return r/(i-1);let l=n[r],u=n[r+1]-l,d=(a-l)/u;return(r+d)/(i-1)}getTangent(e,t){let n=1e-4,r=e-n,i=e+n;r<0&&(r=0),i>1&&(i=1);let a=this.getPoint(r),o=this.getPoint(i),s=t||(a.isVector2?new H:new U);return s.copy(o).sub(a).normalize(),s}getTangentAt(e,t){let n=this.getUtoTmapping(e);return this.getTangent(n,t)}computeFrenetFrames(e,t=!1){let n=new U,r=[],i=[],a=[],o=new U,s=new K;for(let t=0;t<=e;t++){let n=t/e;r[t]=this.getTangentAt(n,new U)}i[0]=new U,a[0]=new U;let c=Number.MAX_VALUE,l=Math.abs(r[0].x),u=Math.abs(r[0].y),d=Math.abs(r[0].z);l<=c&&(c=l,n.set(1,0,0)),u<=c&&(c=u,n.set(0,1,0)),d<=c&&n.set(0,0,1),o.crossVectors(r[0],n).normalize(),i[0].crossVectors(r[0],o),a[0].crossVectors(r[0],i[0]);for(let t=1;t<=e;t++){if(i[t]=i[t-1].clone(),a[t]=a[t-1].clone(),o.crossVectors(r[t-1],r[t]),o.length()>2**-52){o.normalize();let e=Math.acos(V(r[t-1].dot(r[t]),-1,1));i[t].applyMatrix4(s.makeRotationAxis(o,e))}a[t].crossVectors(r[t],i[t])}if(t===!0){let t=Math.acos(V(i[0].dot(i[e]),-1,1));t/=e,r[0].dot(o.crossVectors(i[0],i[e]))>0&&(t=-t);for(let n=1;n<=e;n++)i[n].applyMatrix4(s.makeRotationAxis(r[n],t*n)),a[n].crossVectors(r[n],i[n])}return{tangents:r,normals:i,binormals:a}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let e={metadata:{version:4.7,type:`Curve`,generator:`Curve.toJSON`}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}},gu=class extends hu{constructor(e=0,t=0,n=1,r=1,i=0,a=Math.PI*2,o=!1,s=0){super(),this.isEllipseCurve=!0,this.type=`EllipseCurve`,this.aX=e,this.aY=t,this.xRadius=n,this.yRadius=r,this.aStartAngle=i,this.aEndAngle=a,this.aClockwise=o,this.aRotation=s}getPoint(e,t=new H){let n=t,r=Math.PI*2,i=this.aEndAngle-this.aStartAngle,a=Math.abs(i)<2**-52;for(;i<0;)i+=r;for(;i>r;)i-=r;i<2**-52&&(i=a?0:r),this.aClockwise===!0&&!a&&(i===r?i=-r:i-=r);let o=this.aStartAngle+e*i,s=this.aX+this.xRadius*Math.cos(o),c=this.aY+this.yRadius*Math.sin(o);if(this.aRotation!==0){let e=Math.cos(this.aRotation),t=Math.sin(this.aRotation),n=s-this.aX,r=c-this.aY;s=n*e-r*t+this.aX,c=n*t+r*e+this.aY}return n.set(s,c)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){let e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}},_u=class extends gu{constructor(e,t,n,r,i,a){super(e,t,n,n,r,i,a),this.isArcCurve=!0,this.type=`ArcCurve`}};function vu(){let e=0,t=0,n=0,r=0;function i(i,a,o,s){e=i,t=o,n=-3*i+3*a-2*o-s,r=2*i-2*a+o+s}return{initCatmullRom:function(e,t,n,r,a){i(t,n,a*(n-e),a*(r-t))},initNonuniformCatmullRom:function(e,t,n,r,a,o,s){let c=(t-e)/a-(n-e)/(a+o)+(n-t)/o,l=(n-t)/o-(r-t)/(o+s)+(r-n)/s;c*=o,l*=o,i(t,n,c,l)},calc:function(i){let a=i*i,o=a*i;return e+t*i+n*a+r*o}}}var yu=new U,bu=new U,xu=new vu,Su=new vu,Cu=new vu,wu=class extends hu{constructor(e=[],t=!1,n=`centripetal`,r=.5){super(),this.isCatmullRomCurve3=!0,this.type=`CatmullRomCurve3`,this.points=e,this.closed=t,this.curveType=n,this.tension=r}getPoint(e,t=new U){let n=t,r=this.points,i=r.length,a=(i-+!this.closed)*e,o=Math.floor(a),s=a-o,c,l;this.closed?o+=o>0?0:(Math.floor(Math.abs(o)/i)+1)*i:s===0&&o===i-1&&(o=i-2,s=1),this.closed||o>0?c=r[(o-1)%i]:(bu.subVectors(r[0],r[1]).add(r[0]),c=bu);let u=r[o%i],d=r[(o+1)%i];if(this.closed||o+2<i?l=r[(o+2)%i]:(yu.subVectors(r[i-1],r[i-2]).add(r[i-1]),l=yu),this.curveType===`centripetal`||this.curveType===`chordal`){let e=this.curveType===`chordal`?.5:.25,t=c.distanceToSquared(u)**+e,n=u.distanceToSquared(d)**+e,r=d.distanceToSquared(l)**+e;n<1e-4&&(n=1),t<1e-4&&(t=n),r<1e-4&&(r=n),xu.initNonuniformCatmullRom(c.x,u.x,d.x,l.x,t,n,r),Su.initNonuniformCatmullRom(c.y,u.y,d.y,l.y,t,n,r),Cu.initNonuniformCatmullRom(c.z,u.z,d.z,l.z,t,n,r)}else this.curveType===`catmullrom`&&(xu.initCatmullRom(c.x,u.x,d.x,l.x,this.tension),Su.initCatmullRom(c.y,u.y,d.y,l.y,this.tension),Cu.initCatmullRom(c.z,u.z,d.z,l.z,this.tension));return n.set(xu.calc(s),Su.calc(s),Cu.calc(s)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(n.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let n=this.points[t];e.points.push(n.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(new U().fromArray(n))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}};function Tu(e,t,n,r,i){let a=(r-t)*.5,o=(i-n)*.5,s=e*e,c=e*s;return(2*n-2*r+a+o)*c+(-3*n+3*r-2*a-o)*s+a*e+n}function Eu(e,t,n,r){return function(e,t){let n=1-e;return n*n*t}(e,t)+function(e,t){return 2*(1-e)*e*t}(e,n)+function(e,t){return e*e*t}(e,r)}function ed(e,t,n,r,i){return function(e,t){let n=1-e;return n*n*n*t}(e,t)+function(e,t){let n=1-e;return 3*n*n*e*t}(e,n)+function(e,t){return 3*(1-e)*e*e*t}(e,r)+function(e,t){return e*e*e*t}(e,i)}var td=class extends hu{constructor(e=new H,t=new H,n=new H,r=new H){super(),this.isCubicBezierCurve=!0,this.type=`CubicBezierCurve`,this.v0=e,this.v1=t,this.v2=n,this.v3=r}getPoint(e,t=new H){let n=t,r=this.v0,i=this.v1,a=this.v2,o=this.v3;return n.set(ed(e,r.x,i.x,a.x,o.x),ed(e,r.y,i.y,a.y,o.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},nd=class extends hu{constructor(e=new U,t=new U,n=new U,r=new U){super(),this.isCubicBezierCurve3=!0,this.type=`CubicBezierCurve3`,this.v0=e,this.v1=t,this.v2=n,this.v3=r}getPoint(e,t=new U){let n=t,r=this.v0,i=this.v1,a=this.v2,o=this.v3;return n.set(ed(e,r.x,i.x,a.x,o.x),ed(e,r.y,i.y,a.y,o.y),ed(e,r.z,i.z,a.z,o.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},rd=class extends hu{constructor(e=new H,t=new H){super(),this.isLineCurve=!0,this.type=`LineCurve`,this.v1=e,this.v2=t}getPoint(e,t=new H){let n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new H){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},id=class extends hu{constructor(e=new U,t=new U){super(),this.isLineCurve3=!0,this.type=`LineCurve3`,this.v1=e,this.v2=t}getPoint(e,t=new U){let n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new U){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},ad=class extends hu{constructor(e=new H,t=new H,n=new H){super(),this.isQuadraticBezierCurve=!0,this.type=`QuadraticBezierCurve`,this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new H){let n=t,r=this.v0,i=this.v1,a=this.v2;return n.set(Eu(e,r.x,i.x,a.x),Eu(e,r.y,i.y,a.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},od=class extends hu{constructor(e=new U,t=new U,n=new U){super(),this.isQuadraticBezierCurve3=!0,this.type=`QuadraticBezierCurve3`,this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new U){let n=t,r=this.v0,i=this.v1,a=this.v2;return n.set(Eu(e,r.x,i.x,a.x),Eu(e,r.y,i.y,a.y),Eu(e,r.z,i.z,a.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},sd=class extends hu{constructor(e=[]){super(),this.isSplineCurve=!0,this.type=`SplineCurve`,this.points=e}getPoint(e,t=new H){let n=t,r=this.points,i=(r.length-1)*e,a=Math.floor(i),o=i-a,s=r[a===0?a:a-1],c=r[a],l=r[a>r.length-2?r.length-1:a+1],u=r[a>r.length-3?r.length-1:a+2];return n.set(Tu(o,s.x,c.x,l.x,u.x),Tu(o,s.y,c.y,l.y,u.y)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(n.clone())}return this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let n=this.points[t];e.points.push(n.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(new H().fromArray(n))}return this}},cd=Object.freeze({__proto__:null,ArcCurve:_u,CatmullRomCurve3:wu,CubicBezierCurve:td,CubicBezierCurve3:nd,EllipseCurve:gu,LineCurve:rd,LineCurve3:id,QuadraticBezierCurve:ad,QuadraticBezierCurve3:od,SplineCurve:sd}),ld=class extends hu{constructor(){super(),this.type=`CurvePath`,this.curves=[],this.autoClose=!1,this.cacheLengths=null}add(e){this.curves.push(e)}closePath(){let e=this.curves[0].getPoint(0),t=this.curves[this.curves.length-1].getPoint(1);if(!e.equals(t)){let n=e.isVector2===!0?`LineCurve`:`LineCurve3`;this.curves.push(new cd[n](t,e))}return this}getPoint(e,t){let n=e*this.getLength(),r=this.getCurveLengths(),i=0;for(;i<r.length;){if(r[i]>=n){let e=r[i]-n,a=this.curves[i],o=a.getLength(),s=o===0?0:1-e/o;return a.getPointAt(s,t)}i++}return null}getLength(){let e=this.getCurveLengths();return e[e.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let e=[],t=0;for(let n=0,r=this.curves.length;n<r;n++)t+=this.curves[n].getLength(),e.push(t);return this.cacheLengths=e,e}getSpacedPoints(e=40){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return this.autoClose&&t.push(t[0]),t}getPoints(e=12){let t=[],n;for(let r=0,i=this.curves;r<i.length;r++){let a=i[r],o=a.isEllipseCurve?e*2:a.isLineCurve||a.isLineCurve3?1:a.isSplineCurve?e*a.points.length:e,s=a.getPoints(o);for(let e=0;e<s.length;e++){let r=s[e];n&&n.equals(r)||(t.push(r),n=r)}}return this.autoClose&&t.length>1&&!t[t.length-1].equals(t[0])&&t.push(t[0]),t}copy(e){super.copy(e),this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let n=e.curves[t];this.curves.push(n.clone())}return this.autoClose=e.autoClose,this.cacheLengths=null,this}toJSON(){let e=super.toJSON();e.autoClose=this.autoClose,e.curves=[];for(let t=0,n=this.curves.length;t<n;t++){let n=this.curves[t];e.curves.push(n.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.autoClose=e.autoClose,this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let n=e.curves[t];this.curves.push(new cd[n.type]().fromJSON(n))}return this.cacheLengths=null,this}},ud=class extends ld{constructor(e){super(),this.type=`Path`,this.currentPoint=new H,e&&this.setFromPoints(e)}setFromPoints(e){this.moveTo(e[0].x,e[0].y);for(let t=1,n=e.length;t<n;t++)this.lineTo(e[t].x,e[t].y);return this}moveTo(e,t){return this.currentPoint.set(e,t),this}lineTo(e,t){let n=new rd(this.currentPoint.clone(),new H(e,t));return this.curves.push(n),this.currentPoint.set(e,t),this}quadraticCurveTo(e,t,n,r){let i=new ad(this.currentPoint.clone(),new H(e,t),new H(n,r));return this.curves.push(i),this.currentPoint.set(n,r),this}bezierCurveTo(e,t,n,r,i,a){let o=new td(this.currentPoint.clone(),new H(e,t),new H(n,r),new H(i,a));return this.curves.push(o),this.currentPoint.set(i,a),this}splineThru(e){let t=new sd([this.currentPoint.clone()].concat(e));return this.curves.push(t),this.currentPoint.copy(e[e.length-1]),this}arc(e,t,n,r,i,a){let o=this.currentPoint.x,s=this.currentPoint.y;return this.absarc(e+o,t+s,n,r,i,a),this}absarc(e,t,n,r,i,a){return this.absellipse(e,t,n,n,r,i,a),this}ellipse(e,t,n,r,i,a,o,s){let c=this.currentPoint.x,l=this.currentPoint.y;return this.absellipse(e+c,t+l,n,r,i,a,o,s),this}absellipse(e,t,n,r,i,a,o,s){let c=new gu(e,t,n,r,i,a,o,s);if(this.curves.length>0){let e=c.getPoint(0);e.equals(this.currentPoint)||this.lineTo(e.x,e.y)}this.curves.push(c);let l=c.getPoint(1);return this.currentPoint.copy(l),this}copy(e){return super.copy(e),this.currentPoint.copy(e.currentPoint),this}toJSON(){let e=super.toJSON();return e.currentPoint=this.currentPoint.toArray(),e}fromJSON(e){return super.fromJSON(e),this.currentPoint.fromArray(e.currentPoint),this}},dd=class extends ud{constructor(e){super(e),this.uuid=gn(),this.type=`Shape`,this.holes=[]}getPointsHoles(e){let t=[];for(let n=0,r=this.holes.length;n<r;n++)t[n]=this.holes[n].getPoints(e);return t}extractPoints(e){return{shape:this.getPoints(e),holes:this.getPointsHoles(e)}}copy(e){super.copy(e),this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let n=e.holes[t];this.holes.push(n.clone())}return this}toJSON(){let e=super.toJSON();e.uuid=this.uuid,e.holes=[];for(let t=0,n=this.holes.length;t<n;t++){let n=this.holes[t];e.holes.push(n.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.uuid=e.uuid,this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let n=e.holes[t];this.holes.push(new ud().fromJSON(n))}return this}};function fd(e,t,n=2){let r=t&&t.length,i=r?t[0]*n:e.length,a=pd(e,0,i,n,!0),o=[],s,c,l;if(!a||a.next===a.prev)return o;if(r&&(a=bd(e,t,a,n)),e.length>80*n){s=e[0],c=e[1];let t=s,r=c;for(let a=n;a<i;a+=n){let n=e[a],i=e[a+1];n<s&&(s=n),i<c&&(c=i),n>t&&(t=n),i>r&&(r=i)}l=Math.max(t-s,r-c),l=l===0?0:32767/l}return hd(a,o,n,s,c,l,0),o}function pd(e,t,n,r,i){let a;if(i===vf(e,t,n,r)>0)for(let i=t;i<n;i+=r)a=hf(i/r|0,e[i],e[i+1],a);else for(let i=n-r;i>=t;i-=r)a=hf(i/r|0,e[i],e[i+1],a);return a&&sf(a,a.next)&&(gf(a),a=a.next),a}function md(e,t){if(!e)return e;t||=e;let n=e,r;do if(r=!1,!n.steiner&&(sf(n,n.next)||of(n.prev,n,n.next)===0)){if(gf(n),(n=t=n.prev)===n.next)break;r=!0}else n=n.next;while(r||n!==t);return t}function hd(e,t,n,r,i,a,o){if(!e)return;!o&&a&&Td(e,r,i,a);let s=e;for(;e.prev!==e.next;){let c=e.prev,l=e.next;if(a?_d(e,r,i,a):gd(e))t.push(c.i,e.i,l.i),gf(e),e=l.next,s=l.next;else if((e=l)===s){o?o===1?(e=vd(md(e),t),hd(e,t,n,r,i,a,2)):o===2&&yd(e,t,n,r,i,a):hd(md(e),t,n,r,i,a,1);break}}}function gd(e){let t=e.prev,n=e,r=e.next;if(of(t,n,r)>=0)return!1;let i=t.x,a=n.x,o=r.x,s=t.y,c=n.y,l=r.y,u=Math.min(i,a,o),d=Math.min(s,c,l),f=Math.max(i,a,o),p=Math.max(s,c,l),m=r.next;for(;m!==t;){if(m.x>=u&&m.x<=f&&m.y>=d&&m.y<=p&&rf(i,s,a,c,o,l,m.x,m.y)&&of(m.prev,m,m.next)>=0)return!1;m=m.next}return!0}function _d(e,t,n,r){let i=e.prev,a=e,o=e.next;if(of(i,a,o)>=0)return!1;let s=i.x,c=a.x,l=o.x,u=i.y,d=a.y,f=o.y,p=Math.min(s,c,l),m=Math.min(u,d,f),h=Math.max(s,c,l),g=Math.max(u,d,f),_=ef(p,m,t,n,r),v=ef(h,g,t,n,r),y=e.prevZ,b=e.nextZ;for(;y&&y.z>=_&&b&&b.z<=v;){if(y.x>=p&&y.x<=h&&y.y>=m&&y.y<=g&&y!==i&&y!==o&&rf(s,u,c,d,l,f,y.x,y.y)&&of(y.prev,y,y.next)>=0||(y=y.prevZ,b.x>=p&&b.x<=h&&b.y>=m&&b.y<=g&&b!==i&&b!==o&&rf(s,u,c,d,l,f,b.x,b.y)&&of(b.prev,b,b.next)>=0))return!1;b=b.nextZ}for(;y&&y.z>=_;){if(y.x>=p&&y.x<=h&&y.y>=m&&y.y<=g&&y!==i&&y!==o&&rf(s,u,c,d,l,f,y.x,y.y)&&of(y.prev,y,y.next)>=0)return!1;y=y.prevZ}for(;b&&b.z<=v;){if(b.x>=p&&b.x<=h&&b.y>=m&&b.y<=g&&b!==i&&b!==o&&rf(s,u,c,d,l,f,b.x,b.y)&&of(b.prev,b,b.next)>=0)return!1;b=b.nextZ}return!0}function vd(e,t){let n=e;do{let r=n.prev,i=n.next.next;!sf(r,i)&&cf(r,n,n.next,i)&&ff(r,i)&&ff(i,r)&&(t.push(r.i,n.i,i.i),gf(n),gf(n.next),n=e=i),n=n.next}while(n!==e);return md(n)}function yd(e,t,n,r,i,a){let o=e;do{let e=o.next.next;for(;e!==o.prev;){if(o.i!==e.i&&af(o,e)){let s=mf(o,e);o=md(o,o.next),s=md(s,s.next),hd(o,t,n,r,i,a,0),hd(s,t,n,r,i,a,0);return}e=e.next}o=o.next}while(o!==e)}function bd(e,t,n,r){let i=[];for(let n=0,a=t.length;n<a;n++){let o=pd(e,t[n]*r,n<a-1?t[n+1]*r:e.length,r,!1);o===o.next&&(o.steiner=!0),i.push(tf(o))}i.sort(xd);for(let e=0;e<i.length;e++)n=Sd(i[e],n);return n}function xd(e,t){let n=e.x-t.x;return n===0&&(n=e.y-t.y)===0&&(n=(e.next.y-e.y)/(e.next.x-e.x)-(t.next.y-t.y)/(t.next.x-t.x)),n}function Sd(e,t){let n=Cd(e,t);if(!n)return t;let r=mf(n,e);return md(r,r.next),md(n,n.next)}function Cd(e,t){let n=t,r=e.x,i=e.y,a=-1/0,o;if(sf(e,n))return n;do{if(sf(e,n.next))return n.next;if(i<=n.y&&i>=n.next.y&&n.next.y!==n.y){let e=n.x+(i-n.y)*(n.next.x-n.x)/(n.next.y-n.y);if(e<=r&&e>a&&(a=e,o=n.x<n.next.x?n:n.next,e===r))return o}n=n.next}while(n!==t);if(!o)return null;let s=o,c=o.x,l=o.y,u=1/0;n=o;do{if(r>=n.x&&n.x>=c&&r!==n.x&&nf(i<l?r:a,i,c,l,i<l?a:r,i,n.x,n.y)){let t=Math.abs(i-n.y)/(r-n.x);ff(n,e)&&(t<u||t===u&&(n.x>o.x||n.x===o.x&&wd(o,n)))&&(o=n,u=t)}n=n.next}while(n!==s);return o}function wd(e,t){return of(e.prev,e,t.prev)<0&&of(t.next,e,e.next)<0}function Td(e,t,n,r){let i=e;do i.z===0&&(i.z=ef(i.x,i.y,t,n,r)),i.prevZ=i.prev,i.nextZ=i.next,i=i.next;while(i!==e);i.prevZ.nextZ=null,i.prevZ=null,Ed(i)}function Ed(e){let t,n=1;do{let r=e,i;e=null;let a=null;for(t=0;r;){t++;let o=r,s=0;for(let e=0;e<n&&(s++,o=o.nextZ);e++);let c=n;for(;s>0||c>0&&o;)s!==0&&(c===0||!o||r.z<=o.z)?(i=r,r=r.nextZ,s--):(i=o,o=o.nextZ,c--),a?a.nextZ=i:e=i,i.prevZ=a,a=i;r=o}a.nextZ=null,n*=2}while(t>1);return e}function ef(e,t,n,r,i){return e=(e-n)*i|0,t=(t-r)*i|0,e=(e|e<<8)&0xff00ff,e=(e|e<<4)&0xf0f0f0f,e=(e|e<<2)&858993459,e=(e|e<<1)&0x55555555,t=(t|t<<8)&0xff00ff,t=(t|t<<4)&0xf0f0f0f,t=(t|t<<2)&858993459,t=(t|t<<1)&0x55555555,e|t<<1}function tf(e){let t=e,n=e;do(t.x<n.x||t.x===n.x&&t.y<n.y)&&(n=t),t=t.next;while(t!==e);return n}function nf(e,t,n,r,i,a,o,s){return(i-o)*(t-s)>=(e-o)*(a-s)&&(e-o)*(r-s)>=(n-o)*(t-s)&&(n-o)*(a-s)>=(i-o)*(r-s)}function rf(e,t,n,r,i,a,o,s){return(e!==o||t!==s)&&nf(e,t,n,r,i,a,o,s)}function af(e,t){return e.next.i!==t.i&&e.prev.i!==t.i&&!df(e,t)&&(ff(e,t)&&ff(t,e)&&pf(e,t)&&(of(e.prev,e,t.prev)||of(e,t.prev,t))||sf(e,t)&&of(e.prev,e,e.next)>0&&of(t.prev,t,t.next)>0)}function of(e,t,n){return(t.y-e.y)*(n.x-t.x)-(t.x-e.x)*(n.y-t.y)}function sf(e,t){return e.x===t.x&&e.y===t.y}function cf(e,t,n,r){let i=uf(of(e,t,n)),a=uf(of(e,t,r)),o=uf(of(n,r,e)),s=uf(of(n,r,t));return!!(i!==a&&o!==s||i===0&&lf(e,n,t)||a===0&&lf(e,r,t)||o===0&&lf(n,e,r)||s===0&&lf(n,t,r))}function lf(e,t,n){return t.x<=Math.max(e.x,n.x)&&t.x>=Math.min(e.x,n.x)&&t.y<=Math.max(e.y,n.y)&&t.y>=Math.min(e.y,n.y)}function uf(e){return e>0?1:e<0?-1:0}function df(e,t){let n=e;do{if(n.i!==e.i&&n.next.i!==e.i&&n.i!==t.i&&n.next.i!==t.i&&cf(n,n.next,e,t))return!0;n=n.next}while(n!==e);return!1}function ff(e,t){return of(e.prev,e,e.next)<0?of(e,t,e.next)>=0&&of(e,e.prev,t)>=0:of(e,t,e.prev)<0||of(e,e.next,t)<0}function pf(e,t){let n=e,r=!1,i=(e.x+t.x)/2,a=(e.y+t.y)/2;do n.y>a!=n.next.y>a&&n.next.y!==n.y&&i<(n.next.x-n.x)*(a-n.y)/(n.next.y-n.y)+n.x&&(r=!r),n=n.next;while(n!==e);return r}function mf(e,t){let n=_f(e.i,e.x,e.y),r=_f(t.i,t.x,t.y),i=e.next,a=t.prev;return e.next=t,t.prev=e,n.next=i,i.prev=n,r.next=n,n.prev=r,a.next=r,r.prev=a,r}function hf(e,t,n,r){let i=_f(e,t,n);return r?(i.next=r.next,i.prev=r,r.next.prev=i,r.next=i):(i.prev=i,i.next=i),i}function gf(e){e.next.prev=e.prev,e.prev.next=e.next,e.prevZ&&(e.prevZ.nextZ=e.nextZ),e.nextZ&&(e.nextZ.prevZ=e.prevZ)}function _f(e,t,n){return{i:e,x:t,y:n,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}function vf(e,t,n,r){let i=0;for(let a=t,o=n-r;a<n;a+=r)i+=(e[o]-e[a])*(e[a+1]+e[o+1]),o=a;return i}var yf=class{static triangulate(e,t,n=2){return fd(e,t,n)}},bf=class e{static area(e){let t=e.length,n=0;for(let r=t-1,i=0;i<t;r=i++)n+=e[r].x*e[i].y-e[i].x*e[r].y;return n*.5}static isClockWise(t){return e.area(t)<0}static triangulateShape(e,t){let n=[],r=[],i=[];xf(e),Sf(n,e);let a=e.length;t.forEach(xf);for(let e=0;e<t.length;e++)r.push(a),a+=t[e].length,Sf(n,t[e]);let o=yf.triangulate(n,r);for(let e=0;e<o.length;e+=3)i.push(o.slice(e,e+3));return i}};function xf(e){let t=e.length;t>2&&e[t-1].equals(e[0])&&e.pop()}function Sf(e,t){for(let n=0;n<t.length;n++)e.push(t[n].x),e.push(t[n].y)}var Cf=class e extends mu{constructor(e=1,t=0){let n=(1+Math.sqrt(5))/2,r=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1];super(r,[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],e,t),this.type=`IcosahedronGeometry`,this.parameters={radius:e,detail:t}}static fromJSON(t){return new e(t.radius,t.detail)}},wf=class e extends es{constructor(e=1,t=1,n=1,r=1){super(),this.type=`PlaneGeometry`,this.parameters={width:e,height:t,widthSegments:n,heightSegments:r};let i=e/2,a=t/2,o=Math.floor(n),s=Math.floor(r),c=o+1,l=s+1,u=e/o,d=t/s,f=[],p=[],m=[],h=[];for(let e=0;e<l;e++){let t=e*d-a;for(let n=0;n<c;n++){let r=n*u-i;p.push(r,-t,0),m.push(0,0,1),h.push(n/o),h.push(1-e/s)}}for(let e=0;e<s;e++)for(let t=0;t<o;t++){let n=t+c*e,r=t+c*(e+1),i=t+1+c*(e+1),a=t+1+c*e;f.push(n,r,a),f.push(r,i,a)}this.setIndex(f),this.setAttribute(`position`,new po(p,3)),this.setAttribute(`normal`,new po(m,3)),this.setAttribute(`uv`,new po(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.widthSegments,t.heightSegments)}},Tf=class e extends es{constructor(e=new dd([new H(0,.5),new H(-.5,-.5),new H(.5,-.5)]),t=12){super(),this.type=`ShapeGeometry`,this.parameters={shapes:e,curveSegments:t};let n=[],r=[],i=[],a=[],o=0,s=0;if(Array.isArray(e)===!1)c(e);else for(let t=0;t<e.length;t++)c(e[t]),this.addGroup(o,s,t),o+=s,s=0;this.setIndex(n),this.setAttribute(`position`,new po(r,3)),this.setAttribute(`normal`,new po(i,3)),this.setAttribute(`uv`,new po(a,2));function c(e){let o=r.length/3,c=e.extractPoints(t),l=c.shape,u=c.holes;bf.isClockWise(l)===!1&&(l=l.reverse());for(let e=0,t=u.length;e<t;e++){let t=u[e];bf.isClockWise(t)===!0&&(u[e]=t.reverse())}let d=bf.triangulateShape(l,u);for(let e=0,t=u.length;e<t;e++){let t=u[e];l=l.concat(t)}for(let e=0,t=l.length;e<t;e++){let t=l[e];r.push(t.x,t.y,0),i.push(0,0,1),a.push(t.x,t.y)}for(let e=0,t=d.length;e<t;e++){let t=d[e],r=t[0]+o,i=t[1]+o,a=t[2]+o;n.push(r,i,a),s+=3}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return Ef(this.parameters.shapes,e)}static fromJSON(t,n){let r=[];for(let e=0,i=t.shapes.length;e<i;e++){let i=n[t.shapes[e]];r.push(i)}return new e(r,t.curveSegments)}};function Ef(e,t){if(t.shapes=[],Array.isArray(e))for(let n=0,r=e.length;n<r;n++){let r=e[n];t.shapes.push(r.uuid)}else t.shapes.push(e.uuid);return t}var ep=class e extends es{constructor(e=1,t=32,n=16,r=0,i=Math.PI*2,a=0,o=Math.PI){super(),this.type=`SphereGeometry`,this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:r,phiLength:i,thetaStart:a,thetaLength:o},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));let s=Math.min(a+o,Math.PI),c=0,l=[],u=new U,d=new U,f=[],p=[],m=[],h=[];for(let f=0;f<=n;f++){let g=[],_=f/n,v=a+_*o,y=e*Math.cos(v),b=Math.sqrt(e*e-y*y),x=0;f===0&&a===0?x=.5/t:f===n&&s===Math.PI&&(x=-.5/t);for(let e=0;e<=t;e++){let n=e/t,a=r+n*i;u.x=-b*Math.cos(a),u.y=y,u.z=b*Math.sin(a),p.push(u.x,u.y,u.z),d.copy(u).normalize(),m.push(d.x,d.y,d.z),h.push(n+x,1-_),g.push(c++)}l.push(g)}for(let e=0;e<n;e++)for(let r=0;r<t;r++){let t=l[e][r+1],i=l[e][r],o=l[e+1][r],c=l[e+1][r+1];(e!==0||a>0)&&f.push(t,i,c),(e!==n-1||s<Math.PI)&&f.push(i,o,c)}this.setIndex(f),this.setAttribute(`position`,new po(p,3)),this.setAttribute(`normal`,new po(m,3)),this.setAttribute(`uv`,new po(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}},tp=class extends es{constructor(e=null){if(super(),this.type=`WireframeGeometry`,this.parameters={geometry:e},e!==null){let t=[],n=new Set,r=new U,i=new U;if(e.index!==null){let a=e.attributes.position,o=e.index,s=e.groups;s.length===0&&(s=[{start:0,count:o.count,materialIndex:0}]);for(let e=0,c=s.length;e<c;++e){let c=s[e],l=c.start,u=c.count;for(let e=l,s=Math.min(o.count,l+u);e<s;e+=3)for(let s=0;s<3;s++){let c=o.getX(e+s),l=o.getX(e+(s+1)%3);r.fromBufferAttribute(a,c),i.fromBufferAttribute(a,l),np(r,i,n)===!0&&(t.push(r.x,r.y,r.z),t.push(i.x,i.y,i.z))}}}else{let a=e.attributes.position;for(let e=0,o=a.count/3;e<o;e++)for(let o=0;o<3;o++){let s=3*e+o,c=3*e+(o+1)%3;r.fromBufferAttribute(a,s),i.fromBufferAttribute(a,c),np(r,i,n)===!0&&(t.push(r.x,r.y,r.z),t.push(i.x,i.y,i.z))}}this.setAttribute(`position`,new po(t,3))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}};function np(e,t,n){let r=`${e.x},${e.y},${e.z}-${t.x},${t.y},${t.z}`,i=`${t.x},${t.y},${t.z}-${e.x},${e.y},${e.z}`;return n.has(r)===!0||n.has(i)===!0?!1:(n.add(r),n.add(i),!0)}var rp=class extends us{constructor(e){super(),this.isShadowMaterial=!0,this.type=`ShadowMaterial`,this.color=new q(0),this.transparent=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.fog=e.fog,this}};function ip(e){let t={};for(let n in e){t[n]={};for(let r in e[n]){let i=e[n][r];if(op(i))i.isRenderTargetTexture?(z(`UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms().`),t[n][r]=null):t[n][r]=i.clone();else if(Array.isArray(i)){if(op(i[0])){let e=[];for(let t=0,n=i.length;t<n;t++)e[t]=i[t].clone();t[n][r]=e}else t[n][r]=i.slice()}else t[n][r]=i}}return t}function ap(e){let t={};for(let n=0;n<e.length;n++){let r=ip(e[n]);for(let e in r)t[e]=r[e]}return t}function op(e){return e&&(e.isColor||e.isMatrix3||e.isMatrix4||e.isVector2||e.isVector3||e.isVector4||e.isTexture||e.isQuaternion)}function sp(e){let t=[];for(let n=0;n<e.length;n++)t.push(e[n].clone());return t}function cp(e){let t=e.getRenderTarget();return t===null?e.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:rr.workingColorSpace}var lp={clone:ip,merge:ap},up=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,dp=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,fp=class extends us{constructor(e){super(),this.isShaderMaterial=!0,this.type=`ShaderMaterial`,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=up,this.fragmentShader=dp,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=ip(e.uniforms),this.uniformsGroups=sp(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.linewidth=e.linewidth,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let n in this.uniforms){let r=this.uniforms[n].value;r&&r.isTexture?t.uniforms[n]={type:`t`,value:r.toJSON(e).uuid}:r&&r.isColor?t.uniforms[n]={type:`c`,value:r.getHex()}:r&&r.isVector2?t.uniforms[n]={type:`v2`,value:r.toArray()}:r&&r.isVector3?t.uniforms[n]={type:`v3`,value:r.toArray()}:r&&r.isVector4?t.uniforms[n]={type:`v4`,value:r.toArray()}:r&&r.isMatrix3?t.uniforms[n]={type:`m3`,value:r.toArray()}:r&&r.isMatrix4?t.uniforms[n]={type:`m4`,value:r.toArray()}:t.uniforms[n]={value:r}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let e in this.extensions)this.extensions[e]===!0&&(n[e]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let r=e.uniforms[n];switch(this.uniforms[n]={},r.type){case`t`:this.uniforms[n].value=t[r.value]||null;break;case`c`:this.uniforms[n].value=new q().setHex(r.value);break;case`v2`:this.uniforms[n].value=new H().fromArray(r.value);break;case`v3`:this.uniforms[n].value=new U().fromArray(r.value);break;case`v4`:this.uniforms[n].value=new G().fromArray(r.value);break;case`m3`:this.uniforms[n].value=new W().fromArray(r.value);break;case`m4`:this.uniforms[n].value=new K().fromArray(r.value);break;default:this.uniforms[n].value=r.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let t in e.extensions)this.extensions[t]=e.extensions[t];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},pp=class extends fp{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type=`RawShaderMaterial`}},mp=class extends us{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type=`MeshStandardMaterial`,this.defines={STANDARD:``},this.color=new q(0xffffff),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new q(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new H(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new ei,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:``},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},hp=class extends mp{constructor(e){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:``,PHYSICAL:``},this.type=`MeshPhysicalMaterial`,this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new H(1,1),this.clearcoatNormalMap=null,this.diffuseRoughnessMap=null,this.ior=1.5,this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessMinimum=100,this.iridescenceThicknessMaximum=400,this.iridescenceThicknessMap=null,this.sheenColor=new q(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new q(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new q(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._diffuseRoughness=0,this._dispersion=0,this._iridescence=0,this._retroreflectivity=0,this._sheen=0,this._transmission=0,this.setValues(e)}get anisotropy(){return this._anisotropy}set anisotropy(e){this._anisotropy>0!=e>0&&this.version++,this._anisotropy=e}get clearcoat(){return this._clearcoat}set clearcoat(e){this._clearcoat>0!=e>0&&this.version++,this._clearcoat=e}get diffuseRoughness(){return this._diffuseRoughness}set diffuseRoughness(e){this._diffuseRoughness>0!=e>0&&this.version++,this._diffuseRoughness=e}get iridescence(){return this._iridescence}set iridescence(e){this._iridescence>0!=e>0&&this.version++,this._iridescence=e}get dispersion(){return this._dispersion}set dispersion(e){this._dispersion>0!=e>0&&this.version++,this._dispersion=e}get reflectivity(){return V(2.5*(this.ior-1)/(this.ior+1),0,1)}set reflectivity(e){this.ior=(1+.4*e)/(1-.4*e)}get retroreflectivity(){return this._retroreflectivity}set retroreflectivity(e){this._retroreflectivity>0!=e>0&&this.version++,this._retroreflectivity=e}get sheen(){return this._sheen}set sheen(e){this._sheen>0!=e>0&&this.version++,this._sheen=e}get transmission(){return this._transmission}set transmission(e){this._transmission>0!=e>0&&this.version++,this._transmission=e}get iridescenceThicknessRange(){return cn(`MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".`),[this.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum]}set iridescenceThicknessRange(e){cn(`MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".`),this.iridescenceThicknessMinimum=e[0],this.iridescenceThicknessMaximum=e[1]}copy(e){return super.copy(e),this.defines={STANDARD:``,PHYSICAL:``},this.anisotropy=e.anisotropy,this.anisotropyRotation=e.anisotropyRotation,this.anisotropyMap=e.anisotropyMap,this.clearcoat=e.clearcoat,this.clearcoatMap=e.clearcoatMap,this.clearcoatRoughness=e.clearcoatRoughness,this.clearcoatRoughnessMap=e.clearcoatRoughnessMap,this.clearcoatNormalMap=e.clearcoatNormalMap,this.clearcoatNormalScale.copy(e.clearcoatNormalScale),this.diffuseRoughness=e.diffuseRoughness,this.diffuseRoughnessMap=e.diffuseRoughnessMap,this.dispersion=e.dispersion,this.ior=e.ior,this.iridescence=e.iridescence,this.iridescenceMap=e.iridescenceMap,this.iridescenceIOR=e.iridescenceIOR,this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum,this.iridescenceThicknessMap=e.iridescenceThicknessMap,this.retroreflectivity=e.retroreflectivity,this.sheen=e.sheen,this.sheenColor.copy(e.sheenColor),this.sheenColorMap=e.sheenColorMap,this.sheenRoughness=e.sheenRoughness,this.sheenRoughnessMap=e.sheenRoughnessMap,this.transmission=e.transmission,this.transmissionMap=e.transmissionMap,this.thickness=e.thickness,this.thicknessMap=e.thicknessMap,this.attenuationDistance=e.attenuationDistance,this.attenuationColor.copy(e.attenuationColor),this.specularIntensity=e.specularIntensity,this.specularIntensityMap=e.specularIntensityMap,this.specularColor.copy(e.specularColor),this.specularColorMap=e.specularColorMap,this}},gp=class extends us{constructor(e){super(),this.isMeshLambertMaterial=!0,this.type=`MeshLambertMaterial`,this.color=new q(0xffffff),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new q(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new H(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new ei,this.combine=0,this.reflectivity=1,this.envMapIntensity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.envMapIntensity=e.envMapIntensity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},_p=class extends us{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type=`MeshDepthMaterial`,this.depthPacking=vt,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},vp=class extends us{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type=`MeshDistanceMaterial`,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function yp(e,t){return!e||e.constructor===t?e:typeof t.BYTES_PER_ELEMENT==`number`?new t(e):Array.prototype.slice.call(e)}function bp(e){return e!==void 0&&e.inTangents!==void 0&&e.outTangents!==void 0}function xp(e){let t=e.length,n=Array(t);for(let e=0;e!==t;++e)n[e]=e;return n.sort(function(t,n){return e[t]-e[n]}),n}function Sp(e,t,n){let r=e.length,i=new e.constructor(r);for(let a=0,o=0;o!==r;++a){let r=n[a]*t;for(let n=0;n!==t;++n)i[o++]=e[r+n]}return i}function Cp(e,t,n,r){let i=1,a=e[0];for(;a!==void 0&&a[r]===void 0;)a=e[i++];if(a===void 0)return;let o=a[r];if(o!==void 0){if(Array.isArray(o))do(o=a[r])!==void 0&&(t.push(a.time),n.push(...o)),a=e[i++];while(a!==void 0);else if(o.toArray!==void 0)do(o=a[r])!==void 0&&(t.push(a.time),o.toArray(n,n.length)),a=e[i++];while(a!==void 0);else do(o=a[r])!==void 0&&(t.push(a.time),n.push(o)),a=e[i++];while(a!==void 0)}}var wp=class{constructor(e,t,n,r){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=r===void 0?new t.constructor(n):r,this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,r=t[n],i=t[n-1];e:{t:{let a;n:{r:if(!(e<r)){for(let a=n+2;;){if(r===void 0){if(e<i)break r;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(i=r,r=t[++n],e<r)break t}a=t.length;break n}if(!(e>=i)){let o=t[1];e<o&&(n=2,i=o);for(let a=n-2;;){if(i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===a)break;if(r=i,i=t[--n-1],e>=i)break t}a=n,n=0;break n}break e}for(;n<a;){let r=n+a>>>1;e<t[r]?a=r:n=r+1}if(r=t[n],(i=t[n-1])===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,i,r)}return this.interpolate_(n,i,e,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,r=this.valueSize,i=e*r;for(let e=0;e!==r;++e)t[e]=n[i+e];return t}interpolate_(){throw Error(`THREE.Interpolant: Call to abstract method.`)}intervalChanged_(){}},Tp=class extends wp{constructor(e,t,n,r){super(e,t,n,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:mt,endingEnd:mt}}intervalChanged_(e,t,n){let r=this.parameterPositions,i=e-2,a=e+1,o=r[i],s=r[a];if(o===void 0)switch(this.getSettings_().endingStart){case ht:i=e,o=2*t-n;break;case gt:i=r.length-2,o=t+r[i]-r[i+1];break;default:i=e,o=n}if(s===void 0)switch(this.getSettings_().endingEnd){case ht:a=e,s=2*n-t;break;case gt:a=1,s=n+r[1]-r[0];break;default:a=e-1,s=t}let c=(n-t)*.5,l=this.valueSize;this._weightPrev=c/(t-o),this._weightNext=c/(s-n),this._offsetPrev=i*l,this._offsetNext=a*l}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,f=this._weightNext,p=(n-t)/(r-t),m=p*p,h=m*p,g=-d*h+2*d*m-d*p,_=(1+d)*h+(-1.5-2*d)*m+(-.5+d)*p+1,v=(-1-f)*h+(1.5+f)*m+.5*p,y=f*h-f*m;for(let e=0;e!==o;++e)i[e]=g*a[l+e]+_*a[c+e]+v*a[s+e]+y*a[u+e];return i}},Ep=class extends wp{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=(n-t)/(r-t),u=1-l;for(let e=0;e!==o;++e)i[e]=a[c+e]*u+a[s+e]*l;return i}},em=class extends wp{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e){return this.copySampleValue_(e-1)}},tm=class extends wp{interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this.inTangents,u=this.outTangents;if(!l||!u){let e=(n-t)/(r-t),l=1-e;for(let t=0;t!==o;++t)i[t]=a[c+t]*l+a[s+t]*e;return i}let d=o*2,f=e-1;for(let p=0;p!==o;++p){let o=a[c+p],m=a[s+p],h=f*d+p*2,g=u[h],_=u[h+1],v=e*d+p*2,y=l[v],b=l[v+1],x=im(n,t,g,y,r);i[p]=nm(x,o,_,b,m)}return i}};function nm(e,t,n,r,i){let a=1-e;return a*a*a*t+3*a*a*e*n+3*a*e*e*r+e*e*e*i}function rm(e,t,n,r,i){let a=1-e;return 3*a*a*(n-t)+6*a*e*(r-n)+3*e*e*(i-r)}function im(e,t,n,r,i){let a=(e-t)/(i-t);for(let o=0;o<8;o++){let o=nm(a,t,n,r,i)-e;if(Math.abs(o)<1e-10)break;let s=rm(a,t,n,r,i);if(Math.abs(s)<1e-10)break;a=Math.max(0,Math.min(1,a-o/s))}return a}var am=class{constructor(e,t,n,r){if(e===void 0)throw Error(`THREE.KeyframeTrack: track name is undefined`);if(t===void 0||t.length===0)throw Error(`THREE.KeyframeTrack: no keyframes in track named `+e);this.name=e,this.times=yp(t,this.TimeBufferType),this.values=yp(n,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:yp(e.times,Array),values:yp(e.values,Array)};let t=e.getInterpolation();t!==e.DefaultInterpolation&&(n.interpolation=t),bp(e.settings)&&(n.settings={inTangents:yp(e.settings.inTangents,Array),outTangents:yp(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new em(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new Ep(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new Tp(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new tm(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case L:t=this.InterpolantFactoryMethodDiscrete;break;case R:t=this.InterpolantFactoryMethodLinear;break;case ft:t=this.InterpolantFactoryMethodSmooth;break;case pt:t=this.InterpolantFactoryMethodBezier}if(t===void 0){let t=`unsupported interpolation for `+this.ValueTypeName+` keyframe track named `+this.name;if(this.createInterpolant===void 0){if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw Error(t)}return z(`KeyframeTrack:`,t),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return L;case this.InterpolantFactoryMethodLinear:return R;case this.InterpolantFactoryMethodSmooth:return ft;case this.InterpolantFactoryMethodBezier:return pt}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]+=e;bp(this.settings)&&(om(this.settings.inTangents,e),om(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]*=e;bp(this.settings)&&(sm(this.settings.inTangents,e),sm(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,r=n.length,i=0,a=r-1;for(;i!==r&&n[i]<e;)++i;for(;a!==-1&&n[a]>t;)--a;if(++a,i!==0||a!==r){i>=a&&(a=Math.max(a,1),i=a-1);let e=this.getValueSize();this.times=n.slice(i,a),this.values=this.values.slice(i*e,a*e)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(B(`KeyframeTrack: Invalid value size in track.`,this),e=!1);let n=this.times,r=this.values,i=n.length;i===0&&(B(`KeyframeTrack: Track is empty.`,this),e=!1);let a=null;for(let t=0;t!==i;t++){let r=n[t];if(typeof r==`number`&&isNaN(r)){B(`KeyframeTrack: Time is not a valid number.`,this,t,r),e=!1;break}if(a!==null&&a>r){B(`KeyframeTrack: Out of order keys.`,this,t,r,a),e=!1;break}a=r}if(r!==void 0&&tn(r))for(let t=0,n=r.length;t!==n;++t){let n=r[t];if(isNaN(n)){B(`KeyframeTrack: Value is not a valid number.`,this,t,n),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),r=this.getInterpolation()===ft,i=e.length-1,a=1;for(let o=1;o<i;++o){let i=!1,s=e[o];if(s!==e[o+1]&&(o!==1||s!==e[0])){if(r)i=!0;else{let e=o*n,r=e-n,a=e+n;for(let o=0;o!==n;++o){let n=t[e+o];if(n!==t[r+o]||n!==t[a+o]){i=!0;break}}}}if(i){if(o!==a){e[a]=e[o];let r=o*n,i=a*n;for(let e=0;e!==n;++e)t[i+e]=t[r+e]}++a}}if(i>0){e[a]=e[i];for(let e=i*n,r=a*n,o=0;o!==n;++o)t[r+o]=t[e+o];++a}return a===e.length?(this.times=e,this.values=t):(this.times=e.slice(0,a),this.values=t.slice(0,a*n)),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=new this.constructor(this.name,e,t);return n.createInterpolant=this.createInterpolant,bp(this.settings)&&(n.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),n}};function om(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]+=t}function sm(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]*=t}am.prototype.ValueTypeName=``,am.prototype.TimeBufferType=Float32Array,am.prototype.ValueBufferType=Float32Array,am.prototype.DefaultInterpolation=R;var cm=class extends am{constructor(e,t,n){super(e,t,n)}};cm.prototype.ValueTypeName=`bool`,cm.prototype.ValueBufferType=Array,cm.prototype.DefaultInterpolation=L,cm.prototype.InterpolantFactoryMethodLinear=void 0,cm.prototype.InterpolantFactoryMethodSmooth=void 0;var lm=class extends am{constructor(e,t,n,r){super(e,t,n,r)}};lm.prototype.ValueTypeName=`color`;var um=class extends am{constructor(e,t,n,r){super(e,t,n,r)}};um.prototype.ValueTypeName=`number`;var dm=class extends wp{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=(n-t)/(r-t),c=e*o;for(let e=c+o;c!==e;c+=4)wn.slerpFlat(i,0,a,c-o,a,c,s);return i}},fm=class extends am{constructor(e,t,n,r){super(e,t,n,r)}InterpolantFactoryMethodLinear(e){return new dm(this.times,this.values,this.getValueSize(),e)}};fm.prototype.ValueTypeName=`quaternion`,fm.prototype.InterpolantFactoryMethodSmooth=void 0;var pm=class extends am{constructor(e,t,n){super(e,t,n)}};pm.prototype.ValueTypeName=`string`,pm.prototype.ValueBufferType=Array,pm.prototype.DefaultInterpolation=L,pm.prototype.InterpolantFactoryMethodLinear=void 0,pm.prototype.InterpolantFactoryMethodSmooth=void 0;var mm=class extends am{constructor(e,t,n,r){super(e,t,n,r)}};mm.prototype.ValueTypeName=`vector`;var hm=class{constructor(e=``,t=-1,n=[],r=_t){this.name=e,this.tracks=n,this.duration=t,this.blendMode=r,this.uuid=gn(),this.userData={},this.duration<0&&this.resetDuration()}static parse(e){let t=[],n=e.tracks,r=1/(e.fps||1);for(let e=0,i=n.length;e!==i;++e)t.push(_m(n[e]).scale(r));let i=new this(e.name,e.duration,t,e.blendMode);return i.uuid=e.uuid,i.userData=JSON.parse(e.userData||`{}`),i}static toJSON(e){let t=[],n=e.tracks,r={name:e.name,duration:e.duration,tracks:t,uuid:e.uuid,blendMode:e.blendMode,userData:JSON.stringify(e.userData)};for(let e=0,r=n.length;e!==r;++e)t.push(am.toJSON(n[e]));return r}static CreateFromMorphTargetSequence(e,t,n,r){let i=t.length,a=[];for(let e=0;e<i;e++){let o=[],s=[];o.push((e+i-1)%i,e,(e+1)%i),s.push(0,1,0);let c=xp(o);o=Sp(o,1,c),s=Sp(s,1,c),!r&&o[0]===0&&(o.push(i),s.push(s[0])),a.push(new um(`.morphTargetInfluences[`+t[e].name+`]`,o,s).scale(1/n))}return new this(e,-1,a)}static findByName(e,t){let n=e;if(!Array.isArray(e)){let t=e;n=t.geometry&&t.geometry.animations||t.animations}for(let e=0;e<n.length;e++)if(n[e].name===t)return n[e];return null}static CreateClipsFromMorphTargetSequences(e,t,n){let r={},i=/^([\w-]*?)([\d]+)$/;for(let t=0,n=e.length;t<n;t++){let n=e[t],a=n.name.match(i);if(a&&a.length>1){let e=a[1],t=r[e];t||(r[e]=t=[]),t.push(n)}}let a=[];for(let e in r)a.push(this.CreateFromMorphTargetSequence(e,r[e],t,n));return a}resetDuration(){let e=this.tracks,t=0;for(let n=0,r=e.length;n!==r;++n){let e=this.tracks[n];t=Math.max(t,e.times[e.times.length-1])}return this.duration=t,this}trim(){for(let e=0;e<this.tracks.length;e++)this.tracks[e].trim(0,this.duration);return this}validate(){let e=!0;for(let t=0;t<this.tracks.length;t++)e&&=this.tracks[t].validate();return e}optimize(){for(let e=0;e<this.tracks.length;e++)this.tracks[e].optimize();return this}clone(){let e=[];for(let t=0;t<this.tracks.length;t++)e.push(this.tracks[t].clone());let t=new this.constructor(this.name,this.duration,e,this.blendMode);return t.userData=JSON.parse(JSON.stringify(this.userData)),t}toJSON(){return this.constructor.toJSON(this)}};function gm(e){switch(e.toLowerCase()){case`scalar`:case`double`:case`float`:case`number`:case`integer`:return um;case`vector`:case`vector2`:case`vector3`:case`vector4`:return mm;case`color`:return lm;case`quaternion`:return fm;case`bool`:case`boolean`:return cm;case`string`:return pm}throw Error(`THREE.KeyframeTrack: Unsupported typeName: `+e)}function _m(e){if(e.type===void 0)throw Error(`THREE.KeyframeTrack: track type undefined, can not parse`);let t=gm(e.type),n;if(e.times===void 0){let t=[],n=[];Cp(e.keys,t,n,`value`),e.times=t,e.values=n}return n=t.parse===void 0?new t(e.name,e.times,e.values,e.interpolation):t.parse(e),bp(e.settings)&&(n.settings={inTangents:yp(e.settings.inTangents,Float32Array),outTangents:yp(e.settings.outTangents,Float32Array)}),n}var vm={enabled:!1,files:{},add:function(e,t){this.enabled!==!1&&(ym(e)||(this.files[e]=t))},get:function(e){if(this.enabled!==!1&&!ym(e))return this.files[e]},remove:function(e){delete this.files[e]},clear:function(){this.files={}}};function ym(e){try{let t=e.slice(e.indexOf(`:`)+1);return new URL(t).protocol===`blob:`}catch{return!1}}var bm=new class{constructor(e,t,n){let r=this,i=!1,a=0,o=0,s,c=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=n,this._abortController=null,this.itemStart=function(e){o++,i===!1&&r.onStart!==void 0&&r.onStart(e,a,o),i=!0},this.itemEnd=function(e){a++,r.onProgress!==void 0&&r.onProgress(e,a,o),a===o&&(i=!1,r.onLoad!==void 0&&r.onLoad())},this.itemError=function(e){r.onError!==void 0&&r.onError(e)},this.resolveURL=function(e){return e=e.normalize(`NFC`),s?s(e):e},this.setURLModifier=function(e){return s=e,this},this.addHandler=function(e,t){return c.push(e,t),this},this.removeHandler=function(e){let t=c.indexOf(e);return t!==-1&&c.splice(t,2),this},this.getHandler=function(e){for(let t=0,n=c.length;t<n;t+=2){let n=c[t],r=c[t+1];if(n.global&&(n.lastIndex=0),n.test(e))return r}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||=new AbortController,this._abortController}},xm=class{constructor(e){this.manager=e===void 0?bm:e,this.crossOrigin=`anonymous`,this.withCredentials=!1,this.path=``,this.resourcePath=``,this.requestHeader={},this.priority=`auto`,this.cache=`default`,typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}load(){}loadAsync(e,t){let n=this;return new Promise(function(r,i){n.load(e,r,t,i)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}setPriority(e){return this.priority=e,this}setCache(e){return this.cache=e,this}abort(){return this}};xm.DEFAULT_MATERIAL_NAME=`__DEFAULT`;var Sm={},Cm=class extends Error{constructor(e,t){super(e),this.response=t}},wm=class extends xm{constructor(e){super(e),this.mimeType=``,this.responseType=``,this._abortController=new AbortController}load(e,t,n,r){e===void 0&&(e=``),this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);let i=vm.get(`file:${e}`);if(i!==void 0){this.manager.itemStart(e),setTimeout(()=>{t&&t(i),this.manager.itemEnd(e)},0);return}if(Sm[e]!==void 0){Sm[e].push({onLoad:t,onProgress:n,onError:r});return}Sm[e]=[],Sm[e].push({onLoad:t,onProgress:n,onError:r});let a=new Request(e,{headers:new Headers(this.requestHeader),credentials:this.withCredentials?`include`:`same-origin`,priority:this.priority,cache:this.cache,signal:typeof AbortSignal.any==`function`?AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]):this._abortController.signal}),o=this.mimeType,s=this.responseType;fetch(a).then(t=>{if(t.status===200||t.status===0){if(t.status===0&&z(`FileLoader: HTTP Status 0 received.`),typeof ReadableStream>`u`||t.body===void 0||t.body.getReader===void 0)return t;let n=Sm[e],r=t.body.getReader(),i=t.headers.get(`X-File-Size`)||t.headers.get(`Content-Length`),a=i?parseInt(i):0,o=a!==0,s=0,c=new ReadableStream({start(e){t();function t(){r.read().then(({done:r,value:i})=>{if(r)e.close();else{s+=i.byteLength;let r=new ProgressEvent(`progress`,{lengthComputable:o,loaded:s,total:a});for(let e=0,t=n.length;e<t;e++){let t=n[e];t.onProgress&&t.onProgress(r)}e.enqueue(i),t()}},t=>{e.error(t)})}}});return new Response(c)}throw new Cm(`fetch for "${t.url}" responded with ${t.status}: ${t.statusText}`,t)}).then(e=>{switch(s){case`arraybuffer`:return e.arrayBuffer();case`blob`:return e.blob();case`document`:return e.text().then(e=>new DOMParser().parseFromString(e,o));case`json`:return e.json();default:if(o===``)return e.text();{let t=/charset="?([^;"\s]*)"?/i.exec(o),n=t&&t[1]?t[1].toLowerCase():void 0,r=new TextDecoder(n);return e.arrayBuffer().then(e=>r.decode(e))}}}).then(t=>{vm.add(`file:${e}`,t);let n=Sm[e];delete Sm[e];for(let e=0,r=n.length;e<r;e++){let r=n[e];r.onLoad&&r.onLoad(t)}}).catch(t=>{let n=Sm[e];if(n===void 0)throw this.manager.itemError(e),t;delete Sm[e];for(let e=0,r=n.length;e<r;e++){let r=n[e];r.onError&&r.onError(t)}this.manager.itemError(e)}).finally(()=>{this.manager.itemEnd(e)}),this.manager.itemStart(e)}setResponseType(e){return this.responseType=e,this}setMimeType(e){return this.mimeType=e,this}abort(){return this._abortController.abort(),this._abortController=new AbortController,this}},Tm=new WeakMap,Em=class extends xm{constructor(e){super(e)}load(e,t,n,r){this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);let i=this,a=vm.get(`image:${e}`);if(a!==void 0){if(a.complete===!0)i.manager.itemStart(e),setTimeout(function(){t&&t(a),i.manager.itemEnd(e)},0);else{let e=Tm.get(a);e===void 0&&(e=[],Tm.set(a,e)),e.push({onLoad:t,onError:r})}return a}let o=nn(`img`);function s(){l(),t&&t(this);let n=Tm.get(this)||[];for(let e=0;e<n.length;e++){let t=n[e];t.onLoad&&t.onLoad(this)}Tm.delete(this),i.manager.itemEnd(e)}function c(t){l(),r&&r(t),vm.remove(`image:${e}`);let n=Tm.get(this)||[];for(let e=0;e<n.length;e++){let r=n[e];r.onError&&r.onError(t)}Tm.delete(this),i.manager.itemError(e),i.manager.itemEnd(e)}function l(){o.removeEventListener(`load`,s,!1),o.removeEventListener(`error`,c,!1)}return o.addEventListener(`load`,s,!1),o.addEventListener(`error`,c,!1),e.slice(0,5)!==`data:`&&this.crossOrigin!==void 0&&(o.crossOrigin=this.crossOrigin),vm.add(`image:${e}`,o),i.manager.itemStart(e),o.fetchPriority=this.priority,o.src=e,o}},eh=class extends xm{constructor(e){super(e)}load(e,t,n,r){let i=new pr,a=new Em(this.manager);return a.setPriority(this.priority),a.setCache(this.cache),a.setCrossOrigin(this.crossOrigin),a.setPath(this.path),a.load(e,function(e){i.image=e,i.needsUpdate=!0,t!==void 0&&t(i)},n,r),i}},th=class extends yi{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type=`Light`,this.color=new q(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},nh=new K,rh=new U,ih=new U,ah=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.filterNode=null,this.shadowNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new H(512,512),this.mapType=_,this.map=null,this.mapPass=null,this.matrix=new K,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new ul,this._frameExtents=new H(1,1),this._viewportCount=1,this._viewports=[new G(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;rh.setFromMatrixPosition(e.matrixWorld),t.position.copy(rh),ih.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(ih),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,r){nh.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(nh,e.coordinateSystem,e.reversedDepth);let i=this._frameExtents,a=r?r.z/i.x:1,o=r?r.w/i.y:1,s=r?r.x/i.x:0,c=r?r.y/i.y:0;e.coordinateSystem===2001||e.reversedDepth?t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),t.multiply(nh)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this.filterNode=e.filterNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.autoUpdate=this.autoUpdate,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},oh=new U,sh=new wn,ch=new U,lh=class extends yi{constructor(){super(),this.isCamera=!0,this.type=`Camera`,this.matrixWorldInverse=new K,this.projectionMatrix=new K,this.projectionMatrixInverse=new K,this.coordinateSystem=Et,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(oh,sh,ch),ch.x===1&&ch.y===1&&ch.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(oh,sh,ch.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){let r=super.updateWorldMatrix(e,t,n);return this.matrixWorld.decompose(oh,sh,ch),ch.x===1&&ch.y===1&&ch.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(oh,sh,ch.set(1,1,1)).invert(),r}clone(){return new this.constructor().copy(this)}},uh=new U,dh=new H,fh=new H,ph=class extends lh{constructor(e=50,t=1,n=.1,r=2e3){super(),this.isPerspectiveCamera=!0,this.type=`PerspectiveCamera`,this.fov=e,this.zoom=1,this.near=n,this.far=r,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=hn*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(mn*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return hn*2*Math.atan(Math.tan(mn*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){uh.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(uh.x,uh.y).multiplyScalar(-e/uh.z),uh.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(uh.x,uh.y).multiplyScalar(-e/uh.z)}getViewSize(e,t){return this.getViewBounds(e,dh,fh),t.subVectors(fh,dh)}setViewOffset(e,t,n,r,i,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(mn*.5*this.fov)/this.zoom,n=2*t,r=this.aspect*n,i=-.5*r,a=this.view;if(this.view!==null&&this.view.enabled){let e=a.fullWidth,o=a.fullHeight;i+=a.offsetX*r/e,t-=a.offsetY*n/o,r*=a.width/e,n*=a.height/o}let o=this.filmOffset;o!==0&&(i+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(i,i+r,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},mh=class extends ah{constructor(){super(new ph(50,1,.5,500)),this.isSpotLightShadow=!0,this.focus=1,this.aspect=1}updateMatrices(e){let t=this.camera,n=hn*2*e.angle*this.focus,r=this.mapSize.width/this.mapSize.height*this.aspect,i=e.distance||t.far;(n!==t.fov||r!==t.aspect||i!==t.far)&&(t.fov=n,t.aspect=r,t.far=i,t.updateProjectionMatrix()),super.updateMatrices(e)}copy(e){return super.copy(e),this.focus=e.focus,this.aspect=e.aspect,this}toJSON(){let e=super.toJSON();return e.focus=this.focus,e.aspect=this.aspect,e}},hh=class extends th{constructor(e,t,n=0,r=Math.PI/3,i=0,a=2){super(e,t),this.isSpotLight=!0,this.type=`SpotLight`,this.position.copy(yi.DEFAULT_UP),this.updateMatrix(),this.target=new yi,this.distance=n,this.angle=r,this.penumbra=i,this.decay=a,this.map=null,this.shadow=new mh}get power(){return this.intensity*Math.PI}set power(e){this.intensity=e/Math.PI}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.angle=e.angle,this.penumbra=e.penumbra,this.decay=e.decay,this.target=e.target.clone(),this.map=e.map,this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.distance=this.distance,t.object.angle=this.angle,t.object.decay=this.decay,t.object.penumbra=this.penumbra,t.object.target=this.target.uuid,this.map&&this.map.isTexture&&(t.object.map=this.map.toJSON(e).uuid),t.object.shadow=this.shadow.toJSON(),t}},gh=class extends ah{constructor(){super(new ph(90,1,.5,500)),this.isPointLightShadow=!0}},_h=class extends th{constructor(e,t,n=0,r=2){super(e,t),this.isPointLight=!0,this.type=`PointLight`,this.distance=n,this.decay=r,this.shadow=new gh}get power(){return this.intensity*4*Math.PI}set power(e){this.intensity=e/(4*Math.PI)}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.decay=e.decay,this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.distance=this.distance,t.object.decay=this.decay,t.object.shadow=this.shadow.toJSON(),t}},vh=class extends lh{constructor(e=-1,t=1,n=1,r=-1,i=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type=`OrthographicCamera`,this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=r,this.near=i,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,r,i,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,r=(this.top+this.bottom)/2,i=n-e,a=n+e,o=r+t,s=r-t;if(this.view!==null&&this.view.enabled){let e=(this.right-this.left)/this.view.fullWidth/this.zoom,t=(this.top-this.bottom)/this.view.fullHeight/this.zoom;i+=e*this.view.offsetX,a=i+e*this.view.width,o-=t*this.view.offsetY,s=o-t*this.view.height}this.projectionMatrix.makeOrthographic(i,a,o,s,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},yh=class extends ah{constructor(){super(new vh(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},bh=class extends th{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type=`DirectionalLight`,this.position.copy(yi.DEFAULT_UP),this.updateMatrix(),this.target=new yi,this.shadow=new yh}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}},xh=class{static extractUrlBase(e){let t=e.lastIndexOf(`/`);return t===-1?`./`:e.slice(0,t+1)}static resolveURL(e,t){return typeof e!=`string`||e===``?``:(/^https?:\/\//i.test(t)&&/^\//.test(e)&&(t=t.replace(/(^https?:\/\/[^\/]+).*/i,`$1`)),/^(https?:)?\/\//i.test(e)||/^data:.*,.*$/i.test(e)||/^blob:.*$/i.test(e)?e:t+e)}},Sh=class extends es{constructor(){super(),this.isInstancedBufferGeometry=!0,this.type=`InstancedBufferGeometry`,this.instanceCount=1/0}copy(e){return super.copy(e),this.instanceCount=e.instanceCount,this}toJSON(){let e=super.toJSON();return e.instanceCount=this.instanceCount,e.isInstancedBufferGeometry=!0,e}},Ch=new WeakMap,wh=class extends xm{constructor(e){super(e),this.isImageBitmapLoader=!0,typeof createImageBitmap>`u`&&z(`ImageBitmapLoader: createImageBitmap() not supported.`),typeof fetch>`u`&&z(`ImageBitmapLoader: fetch() not supported.`),this.options={premultiplyAlpha:`none`},this._abortController=new AbortController}setOptions(e){return this.options=e,this}load(e,t,n,r){e===void 0&&(e=``),this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);let i=this,a=vm.get(`image-bitmap:${e}`);if(a!==void 0){if(i.manager.itemStart(e),a.then){a.then(n=>{Ch.has(a)===!0?(r&&r(Ch.get(a)),i.manager.itemError(e),i.manager.itemEnd(e)):(t&&t(n),i.manager.itemEnd(e))});return}setTimeout(function(){t&&t(a),i.manager.itemEnd(e)},0);return}let o={};o.credentials=this.withCredentials||this.crossOrigin!==`anonymous`?`include`:`same-origin`,o.headers=this.requestHeader,o.priority=this.priority,o.cache=this.cache,o.signal=typeof AbortSignal.any==`function`?AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]):this._abortController.signal;let s=fetch(e,o).then(function(e){return e.blob()}).then(function(e){return createImageBitmap(e,Object.assign({},i.options,{colorSpaceConversion:`none`}))}).then(function(n){return vm.add(`image-bitmap:${e}`,n),t&&t(n),i.manager.itemEnd(e),n}).catch(function(t){r&&r(t),Ch.set(s,t),vm.remove(`image-bitmap:${e}`),i.manager.itemError(e),i.manager.itemEnd(e)});vm.add(`image-bitmap:${e}`,s),i.manager.itemStart(e)}abort(){return this._abortController.abort(),this._abortController=new AbortController,this}},Th=-90,Eh=1,eg=class extends yi{constructor(e,t,n){super(),this.type=`CubeCamera`,this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let r=new ph(Th,Eh,e,t);r.layers=this.layers,this.add(r);let i=new ph(Th,Eh,e,t);i.layers=this.layers,this.add(i);let a=new ph(Th,Eh,e,t);a.layers=this.layers,this.add(a);let o=new ph(Th,Eh,e,t);o.layers=this.layers,this.add(o);let s=new ph(Th,Eh,e,t);s.layers=this.layers,this.add(s);let c=new ph(Th,Eh,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,r,i,a,o,s]=t;for(let e of t)this.remove(e);if(e===2e3)n.up.set(0,1,0),n.lookAt(1,0,0),r.up.set(0,1,0),r.lookAt(-1,0,0),i.up.set(0,0,-1),i.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),s.up.set(0,1,0),s.lookAt(0,0,-1);else if(e===2001)n.up.set(0,-1,0),n.lookAt(-1,0,0),r.up.set(0,-1,0),r.lookAt(1,0,0),i.up.set(0,0,1),i.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),s.up.set(0,-1,0),s.lookAt(0,0,-1);else throw Error(`THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: `+e);for(let e of t)this.add(e),e.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:r}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[i,a,o,s,c,l]=this.children,u=e.getRenderTarget(),d=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),p=e.xr.enabled;e.xr.enabled=!1;let m=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let h=!1;h=e.isWebGLRenderer===!0?e.state.buffers.depth.getReversed():e.reversedDepthBuffer,e.setRenderTarget(n,0,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,i),e.setRenderTarget(n,1,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,3,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,s),e.setRenderTarget(n,4,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=m,e.setRenderTarget(n,5,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(u,d,f),e.xr.enabled=p,n.texture.needsPMREMUpdate=!0}},tg=class extends ph{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}},ng=RegExp(`[\\[\\]\\.:\\/]`,`g`),rg=`[^\\[\\]\\.:\\/]`,ig=`((?:WC+[\\/:])*)`.replace(`WC`,rg),ag=`(?:\\.(WC+)(?:\\[(.+)\\])?)?`.replace(`WC`,rg),og=`\\.(WC+)(?:\\[(.+)\\])?`.replace(`WC`,rg),sg=RegExp(`^`+ig+`([^\\[\\]:\\/]+)?`+ag+og+`$`),cg=[`material`,`materials`,`bones`,`map`],lg=[`__proto__`,`constructor`,`prototype`],ug=class{constructor(e,t,n){let r=n||dg.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,r)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,r=this._bindings[n];r!==void 0&&r.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let r=this._targetGroup.nCachedObjects_,i=n.length;r!==i;++r)n[r].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},dg=class e{constructor(t,n,r){this.path=n,this.parsedPath=r||e.parseTrackName(n),this.node=e.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,n,r){return t&&t.isAnimationObjectGroup?new e.Composite(t,n,r):new e(t,n,r)}static sanitizeNodeName(e){return e.replace(/\s/g,`_`).replace(ng,``)}static parseTrackName(e){let t=sg.exec(e);if(t===null)throw Error(`THREE.PropertyBinding: Cannot parse trackName: `+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},r=n.nodeName&&n.nodeName.lastIndexOf(`.`);if(r!==void 0&&r!==-1){let e=n.nodeName.substring(r+1);cg.indexOf(e)!==-1&&(n.nodeName=n.nodeName.substring(0,r),n.objectName=e)}if(n.propertyName===null||n.propertyName.length===0)throw Error(`THREE.PropertyBinding: can not parse propertyName from trackName: `+e);return n}static findNode(e,t){if(t===void 0||t===``||t===`.`||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(e){for(let r=0;r<e.length;r++){let i=e[r];if(i.name===t||i.uuid===t)return i;let a=n(i.children);if(a)return a}return null},r=n(e.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)e[t++]=n[r]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let t=this.node,n=this.parsedPath,r=n.objectName,i=n.propertyName,a=n.propertyIndex;if(t||(t=e.findNode(this.rootNode,n.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){z(`PropertyBinding: No target node found for track: `+this.path+`.`);return}if(lg.includes(r)||lg.includes(n.objectIndex)||lg.includes(i)||lg.includes(a)){B(`PropertyBinding: Can not bind to unsafe property for track: `+this.path+`.`);return}if(r){let e=n.objectIndex;switch(r){case`materials`:if(!t.material){B(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.materials){B(`PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.`,this);return}t=t.material.materials;break;case`bones`:if(!t.skeleton){B(`PropertyBinding: Can not bind to bones as node does not have a skeleton.`,this);return}t=t.skeleton.bones;for(let n=0;n<t.length;n++)if(t[n].name===e){e=n;break}break;case`map`:if(`map`in t){t=t.map;break}if(!t.material){B(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.map){B(`PropertyBinding: Can not bind to material.map as node.material does not have a map.`,this);return}t=t.material.map;break;default:if(t[r]===void 0){B(`PropertyBinding: Can not bind to objectName of node undefined.`,this);return}t=t[r]}if(e!==void 0){if(t[e]===void 0){B(`PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.`,this,t);return}t=t[e]}}let o=t[i];if(o===void 0){B(`PropertyBinding: Trying to update property for track: `+n.nodeName+`.`+i+` but it wasn't found.`,t);return}let s=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?s=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(s=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(a!==void 0){if(i===`morphTargetInfluences`){if(!t.geometry){B(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.`,this);return}if(!t.geometry.morphAttributes){B(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.`,this);return}t.morphTargetDictionary[a]!==void 0&&(a=t.morphTargetDictionary[a])}if(o[a]===void 0){B(`PropertyBinding: Trying to update property index for track: `+this.path+` but it wasn't found.`,t);return}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=a}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][s]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};dg.Composite=ug,dg.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3},dg.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2},dg.prototype.GetterByBindingType=[dg.prototype._getValue_direct,dg.prototype._getValue_array,dg.prototype._getValue_arrayElement,dg.prototype._getValue_toArray],dg.prototype.SetterByBindingTypeAndVersioning=[[dg.prototype._setValue_direct,dg.prototype._setValue_direct_setNeedsUpdate,dg.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[dg.prototype._setValue_array,dg.prototype._setValue_array_setNeedsUpdate,dg.prototype._setValue_array_setMatrixWorldNeedsUpdate],[dg.prototype._setValue_arrayElement,dg.prototype._setValue_arrayElement_setNeedsUpdate,dg.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[dg.prototype._setValue_fromArray,dg.prototype._setValue_fromArray_setNeedsUpdate,dg.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var fg=new K,pg=class{constructor(e,t,n=0,r=1/0){this.ray=new hs(e,t),this.near=n,this.far=r,this.camera=null,this.layers=new ti,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,t.projectionMatrix.elements[14]).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):B(`Raycaster: Unsupported camera type: `+t.type)}setFromXRController(e){return fg.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(fg),this}intersectObject(e,t=!0,n=[]){return hg(e,this,n,t),n.sort(mg),n}intersectObjects(e,t=!0,n=[]){for(let r=0,i=e.length;r<i;r++)hg(e[r],this,n,t);return n.sort(mg),n}};function mg(e,t){return e.distance-t.distance}function hg(e,t,n,r){let i=!0;if(e.layers.test(t.layers)&&e.raycast(t,n)===!1&&(i=!1),i===!0&&r===!0){let r=e.children;for(let e=0,i=r.length;e<i;e++)hg(r[e],t,n,!0)}}var gg=class{constructor(e=1,t=0,n=0){this.radius=e,this.phi=t,this.theta=n}set(e,t,n){return this.radius=e,this.phi=t,this.theta=n,this}copy(e){return this.radius=e.radius,this.phi=e.phi,this.theta=e.theta,this}makeSafe(){let e=1e-6;return this.phi=V(this.phi,e,Math.PI-e),this}setFromVector3(e){return this.setFromCartesianCoords(e.x,e.y,e.z)}setFromCartesianCoords(e,t,n){return this.radius=Math.sqrt(e*e+t*t+n*n),this.radius===0?(this.theta=0,this.phi=0):(this.theta=Math.atan2(e,n),this.phi=Math.acos(V(t/this.radius,-1,1))),this}clone(){return new this.constructor().copy(this)}};(class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,r){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,r)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,r){let i=this.elements;return i[0]=e,i[2]=t,i[1]=n,i[3]=r,this}});var _g=class extends dn{constructor(e,t=null){super(),this.object=e,this.domElement=t,this.enabled=!0,this.state=-1,this.keys={},this.mouseButtons={LEFT:null,MIDDLE:null,RIGHT:null},this.touches={ONE:null,TWO:null}}connect(e){this.domElement!==null&&this.disconnect(),this.domElement=e}disconnect(){}dispose(){}update(){}};function vg(e,t,n,r){let i=yg(r);switch(n){case A:return e*t;case P:case te:return e*t/i.components*i.byteLength;case ne:case re:return e*t*2/i.components*i.byteLength;case j:return e*t*3/i.components*i.byteLength;case M:case ie:return e*t*4/i.components*i.byteLength;case ae:case oe:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case se:case ce:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case ue:case fe:return Math.max(e,16)*Math.max(t,8)/4;case le:case de:return Math.max(e,8)*Math.max(t,8)/2;case pe:case me:case ge:case _e:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case he:case ve:case ye:case be:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case xe:return Math.floor((e+4)/5)*Math.floor((t+3)/4)*16;case Se:return Math.floor((e+4)/5)*Math.floor((t+4)/5)*16;case Ce:return Math.floor((e+5)/6)*Math.floor((t+4)/5)*16;case we:return Math.floor((e+5)/6)*Math.floor((t+5)/6)*16;case Te:return Math.floor((e+7)/8)*Math.floor((t+4)/5)*16;case Ee:return Math.floor((e+7)/8)*Math.floor((t+5)/6)*16;case et:return Math.floor((e+7)/8)*Math.floor((t+7)/8)*16;case tt:return Math.floor((e+9)/10)*Math.floor((t+4)/5)*16;case nt:return Math.floor((e+9)/10)*Math.floor((t+5)/6)*16;case rt:return Math.floor((e+9)/10)*Math.floor((t+7)/8)*16;case it:return Math.floor((e+9)/10)*Math.floor((t+9)/10)*16;case at:return Math.floor((e+11)/12)*Math.floor((t+9)/10)*16;case ot:return Math.floor((e+11)/12)*Math.floor((t+11)/12)*16;case st:case F:case ct:return Math.ceil(e/4)*Math.ceil(t/4)*16;case lt:case ut:return Math.ceil(e/4)*Math.ceil(t/4)*8;case I:case dt:return Math.ceil(e/4)*Math.ceil(t/4)*16}throw Error(`Unable to determine texture byte length for ${n} format.`)}function yg(e){switch(e){case _:case v:return{byteLength:1,components:1};case b:case y:case w:return{byteLength:2,components:1};case T:case E:return{byteLength:2,components:4};case S:case x:case C:return{byteLength:4,components:1};case O:case k:return{byteLength:4,components:3}}throw Error(`THREE.TextureUtils: Unknown texture type ${e}.`)}typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`register`,{detail:{revision:`188`}})),typeof window<`u`&&(window.__THREE__?z(`WARNING: Multiple instances of Three.js being imported.`):window.__THREE__=`188`);function bg(){let e=null,t=!1,n=null,r=null;function i(t,a){r=e.requestAnimationFrame(i),n(t,a)}return{start:function(){t!==!0&&n!==null&&e!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function xg(e){let t=new WeakMap;function n(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer(),s;if(e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback(),r instanceof Float32Array)s=e.FLOAT;else if(typeof Float16Array<`u`&&r instanceof Float16Array)s=e.HALF_FLOAT;else if(r instanceof Uint16Array)s=e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}function r(t,n,r){let a=n.array,o=n.updateRanges;if(e.bindBuffer(r,t),o.length===0)e.bufferSubData(r,0,a);else{o.sort(i);let t=0;for(let e=1;e<o.length;e++){let n=o[t],r=o[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,o[t]=r)}o.length=t+1;for(let t=0,n=o.length;t<n;t++){let n=o[t];e.bufferSubData(r,n.start*a.BYTES_PER_ELEMENT,a,n.start,n.count)}n.clearUpdateRanges()}n.onUploadCallback()}function i(e,t){return e.start-t.start}return{get:function(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)},remove:function(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))},update:function(e,i){if(e.isInterleavedBufferAttribute&&(e=e.data),e.isGLBufferAttribute){let n=t.get(e);(!n||n.version<e.version)&&t.set(e,{buffer:e.buffer,type:e.type,bytesPerElement:e.elementSize,version:e.version});return}let a=t.get(e);if(a===void 0)t.set(e,n(e,i));else if(a.version<e.version){if(a.size!==e.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);r(a.buffer,e,i),a.version=e.version}}}}var J={alphahash_fragment:`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,alphahash_pars_fragment:`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,alphamap_fragment:`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,alphamap_pars_fragment:`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,alphatest_fragment:`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,alphatest_pars_fragment:`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,aomap_fragment:`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	#if defined( STANDARD )
		reflectedLight.indirectDiffuse *= computeMultiBounceOcclusion( ambientOcclusion, material.diffuseContribution );
	#else
		reflectedLight.indirectDiffuse *= ambientOcclusion;
	#endif
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= computeSpecularOcclusion( saturate( dot( geometryClearcoatNormal, geometryViewDir ) ), ambientOcclusion, material.clearcoatRoughness );
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		float specularOcclusion = computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
		reflectedLight.indirectSpecular *= computeMultiBounceOcclusion( specularOcclusion, material.specularColorBlended );
	#endif
#endif`,aomap_pars_fragment:`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,batching_pars_vertex:`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,batching_vertex:`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,begin_vertex:`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,beginnormal_vertex:`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,bsdfs:`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,iridescence_fragment:`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,bumpmap_pars_fragment:`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,clipping_planes_fragment:`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,clipping_planes_pars_fragment:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,clipping_planes_pars_vertex:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,clipping_planes_vertex:`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,color_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,color_pars_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,color_pars_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,color_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,common:`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,defaultnormal_vertex:`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,displacementmap_pars_vertex:`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,displacementmap_vertex:`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,emissivemap_fragment:`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,emissivemap_pars_fragment:`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,colorspace_fragment:`gl_FragColor = linearToOutputTexel( gl_FragColor );`,colorspace_pars_fragment:`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,envmap_fragment:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,envmap_common_pars_fragment:`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,envmap_pars_fragment:`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,envmap_pars_vertex:`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,envmap_physical_pars_fragment:`#ifdef USE_ANISOTROPY
	vec3 getAnisotropyBentNormal( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
		vec3 bentNormal = cross( bitangent, viewDir );
		bentNormal = normalize( cross( bentNormal, bitangent ) );
		return normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
	}
#endif
#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				return getIBLRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					return getIBLRetroRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,envmap_vertex:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,fog_vertex:`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,fog_pars_vertex:`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,fog_fragment:`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,fog_pars_fragment:`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,gradientmap_pars_fragment:`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( textureLod( gradientMap, coord, 0.0 ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,lightmap_pars_fragment:`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,lights_lambert_fragment:`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,lights_lambert_pars_fragment:`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,lights_pars_begin:`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
	vec3 getHemisphereLightRadiance( const in HemisphereLight hemiLight, const in vec3 radianceVec, const in float roughness ) {
		float alpha = pow2( roughness );
		float t = 2.0 * alpha / ( 1.0 + alpha );
		float dotRL = dot( radianceVec, hemiLight.direction );
		float pixelHalfWidth = 0.5 * length( vec2( dFdx( dotRL ), dFdy( dotRL ) ) );
		float lobeWidth2 = pow2( t ) * ( 1.0 - pow2( dotRL ) );
		float upper = sqrt( pow2( dotRL + pixelHalfWidth ) + lobeWidth2 );
		float lower = sqrt( pow2( dotRL - pixelHalfWidth ) + lobeWidth2 );
		float hemiSpecularWeight = saturate( dotRL / max( upper + lower, 2e-4 ) + 0.5 );
		return mix( hemiLight.groundColor, hemiLight.skyColor, hemiSpecularWeight ) * RECIPROCAL_PI;
	}
#endif
vec3 getIndirectLightRadiance( const in vec3 lookupVec, const in vec3 lookupNormal, const in float roughness ) {
	vec3 radiance = getAmbientLightIrradiance( ambientLightColor ) * RECIPROCAL_PI;
	#if ( NUM_HEMI_LIGHTS > 0 )
		vec3 radianceVec = normalize( mix( lookupVec, lookupNormal, pow4( roughness ) ) );
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			radiance += getHemisphereLightRadiance( hemisphereLights[ i ], radianceVec, roughness );
		}
		#pragma unroll_loop_end
	#endif
	return radiance;
}
#include <lightprobes_pars_fragment>`,lights_toon_fragment:`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,lights_toon_pars_fragment:`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,lights_phong_fragment:`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,lights_phong_pars_fragment:`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,lights_physical_fragment:`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,lights_physical_pars_fragment:`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = textureLod( dfgLUT, vec2( roughness, dotNV ), 0.0 ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = textureLod( ltc_1, uv, 0.0 );
		vec4 t2 = textureLod( ltc_2, uv, 0.0 );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = textureLod( ltc_1, uvClearcoat, 0.0 );
			vec4 t2Clearcoat = textureLod( ltc_2, uvClearcoat, 0.0 );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 indirectSpecular = radiance * ( singleScattering + multiScattering );
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}
vec3 computeMultiBounceOcclusion( const in float visibility, const in vec3 albedo ) {
	vec3 a = 2.0404 * albedo - 0.3324;
	vec3 b = - 4.7951 * albedo + 0.6417;
	vec3 c = 2.7552 * albedo + 0.6903;
	return max( vec3( visibility ), ( ( visibility * a + b ) * visibility + c ) * visibility );
}`,lights_fragment_begin:`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = textureLod( dfgLUT, vec2( material.roughness, dotNVms ), 0.0 ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal ) * probesIntensity[ i ];
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 radianceNormal = getAnisotropyBentNormal( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 radianceNormal = geometryNormal;
	#endif
	vec3 radiance = getIndirectLightRadiance( reflect( - geometryViewDir, radianceNormal ), radianceNormal, material.roughness );
	#ifdef USE_RETROREFLECTION
		radiance = mix( radiance, getIndirectLightRadiance( geometryViewDir, radianceNormal, material.roughness ), saturate( material.retroreflectivity ) );
	#endif
	vec3 clearcoatRadiance = vec3( 0.0 );
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIndirectLightRadiance( reflect( - geometryViewDir, geometryClearcoatNormal ), geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,lights_fragment_maps:`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			irradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,lights_fragment_end:`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,lightprobes_pars_fragment:`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
uniform float probesIntensity[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5 * step( 1.5, probesResolution );
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ), 0.0 );
	vec4 s1 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s2 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s3 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s4 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s5 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s6 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,logdepthbuf_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,logdepthbuf_pars_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_pars_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,map_fragment:`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,map_pars_fragment:`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,map_particle_fragment:`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,map_particle_pars_fragment:`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,metalnessmap_fragment:`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,metalnessmap_pars_fragment:`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,morphinstance_vertex:`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,morphcolor_vertex:`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,morphnormal_vertex:`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,morphtarget_pars_vertex:`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,morphtarget_vertex:`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,normal_fragment_begin:`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,normal_fragment_maps:`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,normal_pars_fragment:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_pars_vertex:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_vertex:`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,normalmap_pars_fragment:`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,clearcoat_normal_fragment_begin:`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,clearcoat_normal_fragment_maps:`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,clearcoat_pars_fragment:`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,iridescence_pars_fragment:`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,opaque_fragment:`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,packing:`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,premultiplied_alpha_fragment:`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,project_vertex:`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,dithering_fragment:`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,dithering_pars_fragment:`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,roughnessmap_fragment:`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,roughnessmap_pars_fragment:`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,shadowmap_pars_fragment:`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = textureLod( shadowMap, shadowCoord.xy, 0.0 ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = textureLod( shadowMap, shadowCoord.xy, 0.0 ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureLod( shadowMap, bd3D, 0.0 ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,shadowmap_pars_vertex:`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,shadowmap_vertex:`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,shadowmask_pars_fragment:`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,skinbase_vertex:`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,skinning_pars_vertex:`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,skinning_vertex:`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,skinnormal_vertex:`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,specularmap_fragment:`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,specularmap_pars_fragment:`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,tonemapping_fragment:`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,tonemapping_pars_fragment:`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,transmission_fragment:`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,transmission_pars_fragment:`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,uv_pars_fragment:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_pars_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,worldpos_vertex:`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,background_vert:`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,background_frag:`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,backgroundCube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,backgroundCube_frag:`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
#ifndef ENVMAP_TYPE_PMREM
vec3 cubeDirection( int axis, float side, vec2 uv ) {
	vec3 d = vec3( 2.0 * uv - 1.0, side );
	return axis == 0 ? d.zxy : axis == 1 ? d.yzx : d;
}
vec4 sampleBlurred( vec3 direction ) {
	vec3 a = abs( direction );
	int axis = a.x > a.z && a.x > a.y ? 0 : a.z > a.y ? 2 : 1;
	vec3 d = direction / max( max( a.x, a.y ), a.z );
	float side = d[ axis ];
	vec2 uv = 0.5 * ( axis == 0 ? d.yz : axis == 1 ? d.zx : d.xy ) + 0.5;
	float size = float( textureSize( envMap, 0 ).x );
	vec2 p = uv * size - 0.5;
	vec2 i = floor( p );
	vec2 f = p - i;
	vec2 s1 = ( 1.0 + f * ( 3.0 + f * ( 3.0 - 2.0 * f ) ) ) / 6.0;
	vec2 s0 = 1.0 - s1;
	vec2 q = 1.0 - f;
	vec2 t0 = ( i + 0.5 - q * q * q / ( 6.0 * s0 ) ) / size;
	vec2 t1 = ( i + 1.5 + f * f * f / ( 6.0 * s1 ) ) / size;
	return mix(
		mix( textureCube( envMap, cubeDirection( axis, side, t0 ) ), textureCube( envMap, cubeDirection( axis, side, vec2( t1.x, t0.y ) ) ), s1.x ),
		mix( textureCube( envMap, cubeDirection( axis, side, vec2( t0.x, t1.y ) ) ), textureCube( envMap, cubeDirection( axis, side, t1 ) ), s1.x ),
		s1.y
	);
}
#endif
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec3 direction = backgroundRotation * vWorldDirection;
		vec4 texColor;
		if ( backgroundBlurriness > 0.0 ) {
			texColor = sampleBlurred( direction );
		} else {
			texColor = textureCube( envMap, direction );
		}
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,cube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,cube_frag:`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,depth_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,depth_frag:`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,distance_vert:`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,distance_frag:`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,equirect_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,equirect_frag:`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,linedashed_vert:`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,linedashed_frag:`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,meshbasic_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,meshbasic_frag:`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshlambert_vert:`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshlambert_frag:`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshmatcap_vert:`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,meshmatcap_frag:`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshnormal_vert:`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,meshnormal_frag:`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,meshphong_vert:`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshphong_frag:`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshphysical_vert:`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,meshphysical_frag:`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshtoon_vert:`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshtoon_frag:`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,points_vert:`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,points_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,shadow_vert:`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,shadow_frag:`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,sprite_vert:`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,sprite_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`},Sg=class extends hr{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new su(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},r=new fu(5,5,5),i=new fp({name:`CubemapFromEquirect`,uniforms:ip(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:1,blending:0});i.uniforms.tEquirect.value=t;let a=new sc(r,i),o=t.minFilter;return t.minFilter===1008&&(t.minFilter=m),new eg(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){let i=e.getRenderTarget();for(let i=0;i<6;i++)e.setRenderTarget(this,i),e.clear(t,n,r);e.setRenderTarget(i)}},Cg=class{constructor(e,t){this._renderer=e,this._name=t,this._cubeCamera=new eg(1,10,null),this._boxMesh=new sc(new fu(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null}fromTexture(e,t){let n;return e.mapping===301||e.mapping===302?(this._cubemapMaterial===null&&(this._cubemapMaterial=e_(this._name)),n=this._cubemapMaterial,n.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=Eg(this._name)),n=this._equirectMaterial),n.uniforms.envMap.value=e,this.render(t,0,n),t}render(e,t,n){let r=this._boxMesh,i=this._cubeCamera;r.material=n,i.renderTarget=e,i.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),i.update(this._renderer,r),e.viewport.set(0,0,e.width,e.height)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=e_(this._name),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Eg(this._name),this._compileMaterial(this._equirectMaterial))}dispose(){this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._boxMesh.geometry.dispose()}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}};function wg(e,t,n){return new Sg(e,{minFilter:g,generateMipmaps:t,type:w,colorSpace:bt,depthBuffer:n})}function Tg(e,t,n){return new fp({name:e,uniforms:t,vertexShader:J.cube_vert,fragmentShader:n,side:1,blending:0,depthTest:!1,depthWrite:!1})}function Eg(e){return Tg(e+`EquirectangularToCubemap`,{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function e_(e){return Tg(e+`CubemapToCubemap`,{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureLod( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ), 0.0 ).rgb, 1.0 );

		}
	`)}var t_=256,n_=256,r_=512,i_=class{constructor(e){this._cubeMapGenerator=new Cg(e,`BackgroundBlur`),this._sourceTarget=null,this._blurMaterial=null}fromTexture(e,t,n=null){let r=t*9-1,i=(r<0?Math.max(r+1,0):2**r)/64,a=Math.min(Math.max(yn(6/i),16),t_),o=Math.min(2*a,n_),s=2/o,c=2/a,l=Math.max(Math.sqrt(Math.max(i*i-c*c/3-s*s/6,0)),.25*c);n!==null&&n.width!==a&&(n.dispose(),n=null),n===null&&(n=wg(a,!1,!1),n.texture.minFilter=m);let u=this._getSourceTarget(e);this._blurMaterial===null&&(this._blurMaterial=a_());let d=this._blurMaterial.uniforms;return d.envMap.value=u.texture,d.falloff.value=-.5/(l*l),d.level.value=Math.log2(u.width/o),d.sourceSize.value=o,d.radius.value=a>16?Math.ceil(4*l/s):0,this._cubeMapGenerator.render(n,0,this._blurMaterial),n}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._cubeMapGenerator.dispose()}_getSourceTarget(e){let t=e.image,n=e.mapping===301||e.mapping===302?t[0].width||t[0].image.width:t.width/8,r=Math.min(Math.max(yn(n),n_),r_);return this._sourceTarget!==null&&this._sourceTarget.width!==r&&(this._sourceTarget.dispose(),this._sourceTarget=null),this._sourceTarget===null&&(this._sourceTarget=wg(r,!0,!1)),this._cubeMapGenerator.fromTexture(e,this._sourceTarget),this._sourceTarget}};function a_(){return Tg(`BackgroundBlur`,{envMap:{value:null},falloff:{value:0},level:{value:0},sourceSize:{value:0},radius:{value:0}},`

		#include <common>

		uniform samplerCube envMap;
		uniform float falloff;
		uniform float level;
		uniform int sourceSize;
		uniform int radius;

		varying vec3 vWorldDirection;

		// The texels of a cube map get smaller towards the edges of a face.
		// Taps read a coarser level there, so that they do not skip texels.
		vec3 sampleSource( vec3 tap ) {

			vec3 a = abs( tap );

			float m = max( a.x, max( a.y, a.z ) );

			return textureLod( envMap, tap, m < 1.0 ? level - 2.0 * log2( m ) : level ).rgb;

		}

		void main() {

			vec3 direction = normalize( vWorldDirection );
			float spacing = 2.0 / float( sourceSize );
			vec3 color = vec3( 0.0 );
			float weightSum = 0.0;

			if ( radius > 0 ) {

				vec3 up = abs( direction.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
				vec3 tangent = normalize( cross( up, direction ) );
				vec3 bitangent = cross( direction, tangent );

				// Weight tangent-plane taps by angular Gaussian and solid angle.
				// Uniform bounds prevent loop unrolling.
				int radius2 = radius * radius;

				for ( int i = - radius; i <= radius; i ++ ) {

					int jMax = int( sqrt( float( radius2 - i * i ) + 0.5 ) );
					float ox = float( i ) * spacing;
					vec3 row = direction + ox * tangent;

					for ( int j = 0; j <= jMax; j ++ ) {

						float oy = float( j ) * spacing;
						float r2 = ox * ox + oy * oy;
						float theta = atan( sqrt( r2 ) );
						float invR = inversesqrt( 1.0 + r2 );
						float weight = exp( falloff * theta * theta ) * invR * invR * invR;
						vec3 dy = oy * bitangent;

						color += weight * sampleSource( row + dy );
						weightSum += weight;

						// Mirrored taps share Gaussian and solid angle weights.
						if ( j > 0 ) {

							color += weight * sampleSource( row - dy );
							weightSum += weight;

						}

					}

				}

			} else {

				// Wide blurs pair every texel of the source with its antipode.
				for ( int axis = 0; axis < 3; axis ++ ) {

					for ( int y = 0; y < sourceSize; y ++ ) {

						for ( int x = 0; x < sourceSize; x ++ ) {

							vec2 st = ( vec2( float( x ), float( y ) ) + 0.5 ) * spacing - 1.0;

							vec3 d = axis == 0 ? vec3( 1.0, st ) : axis == 1 ? vec3( st.x, 1.0, st.y ) : vec3( st, 1.0 );
							float r2 = dot( d, d );
							float solidAngle = inversesqrt( r2 * r2 * r2 );
							float theta = acos( clamp( dot( direction, d * inversesqrt( r2 ) ), - 1.0, 1.0 ) );
							float weight = exp( falloff * theta * theta ) * solidAngle;

							color += weight * textureLod( envMap, d, level ).rgb;
							weightSum += weight;

							theta = PI - theta;
							weight = exp( falloff * theta * theta ) * solidAngle;

							color += weight * textureLod( envMap, - d, level ).rgb;
							weightSum += weight;

						}

					}

				}

			}

			gl_FragColor = vec4( color / weightSum, 1.0 );

		}
	`)}var Y={common:{diffuse:{value:new q(0xffffff)},opacity:{value:1},map:{value:null},mapTransform:{value:new W},alphaMap:{value:null},alphaMapTransform:{value:new W},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new W}},envmap:{envMap:{value:null},envMapRotation:{value:new W},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new W}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new W}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new W},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new W},normalScale:{value:new H(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new W},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new W}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new W}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new W}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new q(0xffffff)}},lights:{ambientLightColor:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]},probesIntensity:{value:[]}},points:{diffuse:{value:new q(0xffffff)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new W},alphaTest:{value:0},uvTransform:{value:new W}},sprite:{diffuse:{value:new q(0xffffff)},opacity:{value:1},center:{value:new H(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new W},alphaMap:{value:null},alphaMapTransform:{value:new W},alphaTest:{value:0}}},o_={basic:{uniforms:ap([Y.common,Y.specularmap,Y.envmap,Y.aomap,Y.lightmap,Y.fog]),vertexShader:J.meshbasic_vert,fragmentShader:J.meshbasic_frag},lambert:{uniforms:ap([Y.common,Y.specularmap,Y.envmap,Y.aomap,Y.lightmap,Y.emissivemap,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.fog,Y.lights,{emissive:{value:new q(0)},envMapIntensity:{value:1}}]),vertexShader:J.meshlambert_vert,fragmentShader:J.meshlambert_frag},phong:{uniforms:ap([Y.common,Y.specularmap,Y.envmap,Y.aomap,Y.lightmap,Y.emissivemap,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.fog,Y.lights,{emissive:{value:new q(0)},specular:{value:new q(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:J.meshphong_vert,fragmentShader:J.meshphong_frag},standard:{uniforms:ap([Y.common,Y.envmap,Y.aomap,Y.lightmap,Y.emissivemap,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.roughnessmap,Y.metalnessmap,Y.fog,Y.lights,{emissive:{value:new q(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:J.meshphysical_vert,fragmentShader:J.meshphysical_frag},toon:{uniforms:ap([Y.common,Y.aomap,Y.lightmap,Y.emissivemap,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.gradientmap,Y.fog,Y.lights,{emissive:{value:new q(0)}}]),vertexShader:J.meshtoon_vert,fragmentShader:J.meshtoon_frag},matcap:{uniforms:ap([Y.common,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.fog,{matcap:{value:null}}]),vertexShader:J.meshmatcap_vert,fragmentShader:J.meshmatcap_frag},points:{uniforms:ap([Y.points,Y.fog]),vertexShader:J.points_vert,fragmentShader:J.points_frag},dashed:{uniforms:ap([Y.common,Y.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:J.linedashed_vert,fragmentShader:J.linedashed_frag},depth:{uniforms:ap([Y.common,Y.displacementmap]),vertexShader:J.depth_vert,fragmentShader:J.depth_frag},normal:{uniforms:ap([Y.common,Y.bumpmap,Y.normalmap,Y.displacementmap,{opacity:{value:1}}]),vertexShader:J.meshnormal_vert,fragmentShader:J.meshnormal_frag},sprite:{uniforms:ap([Y.sprite,Y.fog]),vertexShader:J.sprite_vert,fragmentShader:J.sprite_frag},background:{uniforms:{uvTransform:{value:new W},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:J.background_vert,fragmentShader:J.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new W}},vertexShader:J.backgroundCube_vert,fragmentShader:J.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:J.cube_vert,fragmentShader:J.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:J.equirect_vert,fragmentShader:J.equirect_frag},distance:{uniforms:ap([Y.common,Y.displacementmap,{referencePosition:{value:new U},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:J.distance_vert,fragmentShader:J.distance_frag},shadow:{uniforms:ap([Y.lights,Y.fog,{color:{value:new q(0)},opacity:{value:1}}]),vertexShader:J.shadow_vert,fragmentShader:J.shadow_frag}};o_.physical={uniforms:ap([o_.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new W},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new W},clearcoatNormalScale:{value:new H(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new W},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new W},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new W},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new W},sheen:{value:0},sheenColor:{value:new q(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new W},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new W},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new W},transmissionSamplerSize:{value:new H},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new W},attenuationDistance:{value:0},attenuationColor:{value:new q(0)},specularColor:{value:new q(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new W},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new W},anisotropyVector:{value:new H},anisotropyMap:{value:null},anisotropyMapTransform:{value:new W}}]),vertexShader:J.meshphysical_vert,fragmentShader:J.meshphysical_frag};var s_={r:0,b:0,g:0},c_=new K,l_=new W;l_.set(-1,0,0,0,1,0,0,0,1);function u_(e,t,n,r,i,a){let o=new q(0),s=i===!0?0:1,c,l,u=null,d=0,f=null,p=new WeakMap,m=null;function h(e){let n=e.isScene===!0?e.background:null;if(n&&n.isTexture){let r=n.mapping;n=(r===301||r===302||r===303||r===304)&&e.backgroundBlurriness>0&&n.isPMREMTexture===!1?g(e):t.get(n)}return n}function g(t){let n=t.background,r=p.get(t);r===void 0&&(r={texture:null,version:0,blurriness:0,renderTarget:null,onTextureDispose:function(){r.texture.removeEventListener(`dispose`,r.onTextureDispose),r.texture=null,r.renderTarget.dispose(),r.renderTarget=null}},p.set(t,r));let i=t.backgroundBlurriness;if(r.texture!==n||r.version!==n.pmremVersion||r.blurriness!==i){let t=n.image;if(!(t&&(n.isCubeTexture===!0?t.length===6&&t.includes(void 0)===!1:t.height>0)))return null;m===null&&(m=new i_(e)),r.renderTarget=m.fromTexture(n,i,r.renderTarget),r.texture!==n&&(r.texture!==null&&r.texture.removeEventListener(`dispose`,r.onTextureDispose),n.addEventListener(`dispose`,r.onTextureDispose),r.texture=n),r.version=n.pmremVersion,r.blurriness=i}return r.renderTarget.texture}function _(t,r){t.getRGB(s_,cp(e)),n.buffers.color.setClear(s_.r,s_.g,s_.b,r,a)}return{getClearColor:function(){return o},setClearColor:function(e,t=1){o.set(e),s=t,_(o,s)},getClearAlpha:function(){return s},setClearAlpha:function(e){s=e,_(o,s)},render:function(t){let r=!1,i=h(t);i===null?_(o,s):i&&i.isColor&&(_(i,1),r=!0);let c=e.xr.getEnvironmentBlendMode();c===`additive`?n.buffers.color.setClear(0,0,0,1,a):c===`alpha-blend`&&n.buffers.color.setClear(0,0,0,0,a),(e.autoClear||r)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))},addToRenderList:function(t,n){let i=h(n);i&&i.isCubeTexture?(l===void 0&&(l=new sc(new fu(1,1,1),new fp({name:`BackgroundCubeMaterial`,uniforms:ip(o_.backgroundCube.uniforms),vertexShader:o_.backgroundCube.vertexShader,fragmentShader:o_.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute(`normal`),l.geometry.deleteAttribute(`uv`),l.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(l)),l.material.uniforms.envMap.value=i,l.material.uniforms.backgroundBlurriness.value=n.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(c_.makeRotationFromEuler(n.backgroundRotation)).transpose(),i.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(l_),l.material.toneMapped=rr.getTransfer(i.colorSpace)!==St,(u!==i||d!==i.version||f!==e.toneMapping)&&(l.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null)):i&&i.isTexture&&(c===void 0&&(c=new sc(new wf(2,2),new fp({name:`BackgroundMaterial`,uniforms:ip(o_.background.uniforms),vertexShader:o_.background.vertexShader,fragmentShader:o_.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute(`normal`),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(c)),c.material.uniforms.t2D.value=i,c.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,c.material.toneMapped=rr.getTransfer(i.colorSpace)!==St,i.matrixAutoUpdate===!0&&i.updateMatrix(),c.material.uniforms.uvTransform.value.copy(i.matrix),(u!==i||d!==i.version||f!==e.toneMapping)&&(c.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),c.layers.enableAll(),t.unshift(c,c.geometry,c.material,0,0,null))},dispose:function(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),p=new WeakMap,m!==null&&(m.dispose(),m=null)}}}function d_(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=u(null),a=i,o=!1;function s(t){return e.bindVertexArray(t)}function c(t){return e.deleteVertexArray(t)}function l(t,n,i,a){let o=a.wireframe===!0,s=r[n.id];s===void 0&&(s={},r[n.id]=s);let c=t.isInstancedMesh===!0?t.id:0,l=s[c];l===void 0&&(l={},s[c]=l);let d=l[i.id];d===void 0&&(d={},l[i.id]=d);let f=d[o];return f===void 0&&(f=u(e.createVertexArray()),d[o]=f),f}function u(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function d(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}function f(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}function p(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function m(e){h(e,0)}function h(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function g(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function _(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function v(n,r,i,a){p();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,d=c.bytesPerElement,f=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.isInterleavedBuffer===!0?t.stride:t.itemSize,p=s.offset;if(t.isInstancedInterleavedBuffer||t.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)h(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)m(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)_(i.location+e,o/i.locationSize,u,r,c*d,(p+o/i.locationSize*e)*d,f)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)h(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)m(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)_(i.location+e,o/i.locationSize,u,r,o*d,o/i.locationSize*e*d,f)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}g()}function y(){b(),o=!0,a!==i&&(a=i,s(a.object))}function b(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:function(n,r,i,c,u){let p=!1,m=l(n,c,i,r);a!==m&&(a=m,s(a.object)),(p=d(n,c,i,u))&&f(n,c,i,u),u!==null&&t.update(u,e.ELEMENT_ARRAY_BUFFER),(p||o)&&(o=!1,v(n,r,i,c),u!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(u).buffer))},reset:y,resetDefaultState:b,dispose:function(){y();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)c(t[e].object),delete t[e];delete n[e]}}delete r[e]}},releaseStatesOfGeometry:function(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)c(t[e].object),delete t[e];delete n[e]}}delete r[e.id]},releaseStatesOfObject:function(e){for(let t in r){let n=r[t],i=e.isInstancedMesh===!0?e.id:0,a=n[i];if(a!==void 0){for(let e in a){let t=a[e];for(let e in t)c(t[e].object),delete t[e];delete a[e]}delete n[i],Object.keys(n).length===0&&delete r[t]}}},releaseStatesOfProgram:function(e){for(let t in r){let n=r[t];for(let t in n){let r=n[t];if(r[e.id]===void 0)continue;let i=r[e.id];for(let e in i)c(i[e].object),delete i[e];delete r[e.id]}}},initAttributes:p,enableAttribute:m,disableUnusedAttributes:g}}function f_(e,t,n){let r;this.setMode=function(e){r=e},this.render=function(t,i){e.drawArrays(r,t,i),n.update(i,r,1)},this.renderInstances=function(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))},this.renderMultiDraw=function(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}}function p_(e,t,n,r){let i;function a(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let o=n.precision===void 0?`highp`:n.precision,s=a(o);s!==o&&(z(`WebGLRenderer:`,o,`not supported, using`,s,`instead.`),o=s);let c=n.reversedDepthBuffer===!0&&t.has(`EXT_clip_control`),l=n.logarithmicDepthBuffer===!0&&c===!1;n.reversedDepthBuffer===!0&&c===!1&&z(`WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.`),n.logarithmicDepthBuffer===!0&&c===!0&&z(`WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.`);let u=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),d=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),f=e.getParameter(e.MAX_TEXTURE_SIZE),p=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),m=e.getParameter(e.MAX_VERTEX_ATTRIBS),h=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),g=e.getParameter(e.MAX_VARYING_VECTORS),_=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),v=e.getParameter(e.MAX_SAMPLES),y=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:function(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i},getMaxPrecision:a,textureFormatReadable:function(t){return t===1023||r.convert(t)===e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)},textureTypeReadable:function(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&n!==1015&&!i&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE))},precision:o,logarithmicDepthBuffer:l,reversedDepthBuffer:c,maxTextures:u,maxVertexTextures:d,maxTextureSize:f,maxCubemapSize:p,maxAttributes:m,maxVertexUniforms:h,maxVaryings:g,maxFragmentUniforms:_,maxSamples:v,samples:y}}function m_(e){let t=this,n=null,r=0,i=!1,a=!1,o=new cs,s=new W,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,l(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=l(e,t,0)},this.setState=function(o,s,u){let d=o.clippingPlanes,f=o.clipIntersection,p=o.clipShadows,m=e.get(o);if(!i||d===null||d.length===0||a&&!p)a?l(null):(c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0);else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=l(d,s,t,u);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}var h_=256,g_=3,__=20,v_=256,y_=16,b_=3,x_=new U,S_=new q,C_=class e{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeMapGenerator=new Cg(e,`PMREM`),this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,r=100,i={}){let{size:a=256,position:o=x_}=i,s=this._renderer;this._setSize(a);let c=this._allocateTarget(),l=this._getSourceTarget(!0);t>0&&(l.texture.mipmapsAutoUpdate=!1);let u=s.autoClear,d=s.autoClearColor,f=s.autoClearDepth,p=s.autoClearStencil,m=e.background;s.autoClear=!0,s.autoClearColor=!0,s.autoClearDepth=!0,s.autoClearStencil=!0,m===null&&(e.background=s.getClearColor(S_));let h=new eg(n,r,l);return h.position.copy(o),h.update(s,e),s.autoClear=u,s.autoClearColor=d,s.autoClearDepth=f,s.autoClearStencil=p,e.background=m,t>0&&(l.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubeMapGenerator.compileCubemapShader()}compileEquirectangularShader(){this._cubeMapGenerator.compileEquirectangularShader()}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._cubeMapGenerator.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(h_,yn(e))}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?h_:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._cubeMapGenerator.fromTexture(e,this._getSourceTarget()),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=wg(e,!1,!1),n=Math.log2(e)-g_;for(let r=0;r<=n;r++)t.texture.mipmaps.push({width:e>>r,height:e>>r});return t.texture.name=`PMREM`,t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=wg(t,!0,e)),this._sourceTarget}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=w_(),this._integrationMaterial=T_());let n=this._cubeSize,r=t.texture.mipmaps.length-1,i=this._ggxMaterial.uniforms;i.envMap.value=this._sourceTarget.texture;let a=this._integrationMaterial.uniforms;a.envMap.value=this._sourceTarget.texture,a.sourceLod.value=Math.log2(n/y_);for(let o=0;o<=r;o++){let s=e.lodToRoughness(o,r);if(o>r-b_)a.roughness.value=s,this._cubeMapGenerator.render(t,o,this._integrationMaterial);else{let e=s>0?Math.log2(n)+.5*Math.log2(6/(v_*s**4))+.5:0;i.roughness.value=s,i.lodBias.value=e,this._cubeMapGenerator.render(t,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=E_());let n=this._blurMaterial,r=n.uniforms,i=this._sourceTarget;r.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,r.envMap.value=i.texture,this._cubeMapGenerator.render(e,0,n),r.envMap.value=e.texture,this._cubeMapGenerator.render(i,0,n)}};function w_(){return Tg(`PMREMGGXConvolution`,{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${v_}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function T_(){return Tg(`PMREMGGXIntegration`,{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:y_}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function E_(){return Tg(`PMREMSphericalGaussianBlur`,{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${__}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`)}function e1(e){let t=new WeakMap,n=new WeakMap,r=null;function i(n){if(n&&n.isTexture){let r=n.mapping;if(r===303||r===304){if(t.has(n))return o(t.get(n).texture,n.mapping);{let r=n.image;if(r&&r.height>0){let i=new Sg(r.height);return i.fromEquirectangularTexture(e,n),t.set(n,i),n.addEventListener(`dispose`,c),o(i.texture,n.mapping)}return null}}}return n}function a(t){if(t&&t.isTexture&&t.isPMREMTexture!==!0){let i=t.mapping,a=i===303||i===304,o=i===301||i===302;if(a||o){let i=n.get(t),c=i===void 0?0:i.texture.pmremVersion;if(t.isRenderTargetTexture&&t.pmremVersion!==c)return r===null&&(r=new C_(e)),i=a?r.fromEquirectangular(t,i):r.fromCubemap(t,i),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),i.texture;if(i!==void 0)return i.texture;{let c=t.image;return a&&c&&c.height>0||o&&c&&s(c)?(r===null&&(r=new C_(e)),i=a?r.fromEquirectangular(t):r.fromCubemap(t),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),t.addEventListener(`dispose`,l),i.texture):null}}}return t}function o(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function s(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}function c(e){let n=e.target;n.removeEventListener(`dispose`,c);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function l(e){let t=e.target;t.removeEventListener(`dispose`,l);let r=n.get(t);r!==void 0&&(n.delete(t),r.dispose())}return{get:function(e,t=!1){return e==null?null:t?a(e):i(e)},dispose:function(){t=new WeakMap,n=new WeakMap,r!==null&&(r.dispose(),r=null)}}}function t1(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r=e.getExtension(n);return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&cn(`WebGLRenderer: `+e+` extension not supported.`),t}}}function n1(e,t,n,r){let i={},a=new WeakMap,o=new FinalizationRegistry(e=>delete i[e]);function s(e){c(e.target)}function c(e){e.index!==null&&t.remove(e.index);for(let n in e.attributes)t.remove(e.attributes[n]);e.removeEventListener(`dispose`,s),delete i[e.id],o.unregister(e);let c=a.get(e);c&&(t.remove(c),a.delete(e)),r.releaseStatesOfGeometry(e),e.isInstancedBufferGeometry===!0&&delete e._maxInstanceCount,n.memory.geometries--}function l(e){let n=e.index,r=e.attributes.position,i=0;if(r===void 0)return;let o=n===null?r.count-1:n.count,s=new(r.count>=65535?fo:uo)(Math.ceil(o/3)*6,1),c=s.array;if(n!==null){let e=n.array;i=n.version;for(let t=0,n=0;t<o;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];c[n++]=r,c[n++]=i,c[n++]=i,c[n++]=a,c[n++]=a,c[n++]=r}}else{i=r.version;for(let e=0,t=0;e<o;e+=3){let n=e+0,r=e+1,i=e+2;c[t++]=n,c[t++]=r,c[t++]=r,c[t++]=i,c[t++]=i,c[t++]=n}}s.version=i;let l=a.get(e);l&&t.remove(l),a.set(e,s)}return{get:function(e,t){return i[t.id]===void 0&&(t.addEventListener(`dispose`,s),i[t.id]=new WeakRef(t),o.register(t,t.id,t),n.memory.geometries++),t},update:function(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)},getWireframeAttribute:function(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&l(e)}else l(e);return a.get(e)},dispose:function(){for(let e in i){let t=i[e].deref();t!==void 0&&c(t)}}}}function r1(e,t,n){let r,i,a;this.setMode=function(e){r=e},this.setIndex=function(e){i=e.type,a=e.bytesPerElement},this.render=function(t,o){e.drawElements(r,o,i,t*a),n.update(o,r,1)},this.renderInstances=function(t,o,s){s!==0&&(e.drawElementsInstanced(r,o,i,t*a,s),n.update(o,r,s))},this.renderMultiDraw=function(e,a,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,a,0,i,e,0,o);let s=0;for(let e=0;e<o;e++)s+=a[e];n.update(s,r,1)}}function i1(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};return{memory:t,render:n,programs:null,autoReset:!0,reset:function(){n.calls=0,n.triangles=0,n.points=0,n.lines=0},update:function(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:B(`WebGLInfo: Unknown draw mode:`,r)}}}}function a1(e,t,n){let r=new WeakMap,i=new G;return{update:function(a,o,s){let c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=l===void 0?0:l.length,d=r.get(o);if(d===void 0||d.count!==u){d!==void 0&&d.texture.dispose();let e=o.morphAttributes.position!==void 0,n=o.morphAttributes.normal!==void 0,a=o.morphAttributes.color!==void 0,s=o.morphAttributes.position||[],c=o.morphAttributes.normal||[],l=o.morphAttributes.color||[],f=0;e===!0&&(f=1),n===!0&&(f=2),a===!0&&(f=3);let p=o.attributes.position.count*f,m=1;p>t.maxTextureSize&&(m=Math.ceil(p/t.maxTextureSize),p=t.maxTextureSize);let h=new Float32Array(p*m*4*u),g=new gr(h,p,m,u);g.type=C,g.needsUpdate=!0;let _=f*4;for(let t=0;t<u;t++){let r=s[t],o=c[t],u=l[t],d=p*m*4*t;for(let t=0;t<r.count;t++){let s=t*_;e===!0&&(i.fromBufferAttribute(r,t),h[d+s+0]=i.x,h[d+s+1]=i.y,h[d+s+2]=i.z,h[d+s+3]=0),n===!0&&(i.fromBufferAttribute(o,t),h[d+s+4]=i.x,h[d+s+5]=i.y,h[d+s+6]=i.z,h[d+s+7]=0),a===!0&&(i.fromBufferAttribute(u,t),h[d+s+8]=i.x,h[d+s+9]=i.y,h[d+s+10]=i.z,h[d+s+11]=u.itemSize===4?i.w:1)}}d={count:u,texture:g,size:new H(p,m)},r.set(o,d);function v(){g.dispose(),r.delete(o),o.removeEventListener(`dispose`,v)}o.addEventListener(`dispose`,v)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)s.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<c.length;e++)t+=c[e];let n=o.morphTargetsRelative?1:1-t;s.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),s.getUniforms().setValue(e,`morphTargetInfluences`,c)}s.getUniforms().setValue(e,`morphTargetsTexture`,d.texture,n),s.getUniforms().setValue(e,`morphTargetsTextureSize`,d.size)}}}function o1(e,t,n,r,i){let a=new WeakMap;function o(e){let t=e.target;t.removeEventListener(`dispose`,o),r.releaseStatesOfObject(t),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:function(r){let s=i.render.frame,c=r.geometry,l=t.get(r,c);if(a.get(l)!==s&&(t.update(l),a.set(l,s)),r.isInstancedMesh&&(r.hasEventListener(`dispose`,o)===!1&&r.addEventListener(`dispose`,o),a.get(r)!==s&&(n.update(r.instanceMatrix,e.ARRAY_BUFFER),r.instanceColor!==null&&n.update(r.instanceColor,e.ARRAY_BUFFER),a.set(r,s))),r.isSkinnedMesh){let e=r.skeleton;a.get(e)!==s&&(e.update(),a.set(e,s))}return l},dispose:function(){a=new WeakMap}}}var s1={1:`LINEAR_TONE_MAPPING`,2:`REINHARD_TONE_MAPPING`,3:`CINEON_TONE_MAPPING`,4:`ACES_FILMIC_TONE_MAPPING`,6:`AGX_TONE_MAPPING`,7:`NEUTRAL_TONE_MAPPING`,5:`CUSTOM_TONE_MAPPING`};function c1(e,t,n,r,i,a){let o=new hr(t,n,{type:e,depthBuffer:i,stencilBuffer:a,samples:r?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),s=null,c=null,l=null,u=new es;u.setAttribute(`position`,new po([-1,3,0,-1,-1,0,3,-1,0],3)),u.setAttribute(`uv`,new po([0,2,0,0,2,0],2));let d=new pp({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),f=new sc(u,d),p=new vh(-1,1,1,-1,0,1),m=null,h=null,g=!1,_,v=null,y=[],b=!1,x=performance.now();this.setSize=function(e,t){o.setSize(e,t),s!==null&&s.setSize(e,t),c!==null&&c.setSize(e,t);for(let n=0;n<y.length;n++){let r=y[n];r.setSize&&r.setSize(e,t)}},this.setEffects=function(e){y=e,b=y.length>0&&y[0].isRenderPass===!0;let t=o.width,n=o.height;y.length>0&&s===null&&(s=new hr(t,n,{type:w,depthBuffer:!1,stencilBuffer:!1}),c=new hr(t,n,{type:w,depthBuffer:!1,stencilBuffer:!1}));let r=i===!0&&y.some(e=>e.needsDepthTexture===!0);r!==(o.depthTexture!==null)&&(r===!0&&l===null&&(l=new lu(t,n),a===!0&&(l.format=ee,l.type=D)),o.dispose(),o.depthTexture=r?l:null,o.resolveDepthBuffer=r,o.storeMultisampledDepthBuffer=r);for(let e=0;e<y.length;e++){let i=y[e];i.setSize&&i.setSize(t,n),r&&i.needsDepthTexture===!0&&i.setDepthTexture&&i.setDepthTexture(l)}},this.begin=function(e,t){if(g||e.toneMapping===0&&y.length===0)return!1;if(v=t,t!==null){let e=t.width,n=t.height;(o.width!==e||o.height!==n)&&this.setSize(e,n)}return b===!1&&e.setRenderTarget(o),_=e.toneMapping,e.toneMapping=0,!0},this.hasRenderPass=function(){return b},this.end=function(e){e.toneMapping=_,g=!0;let t=performance.now(),n=(t-x)/1e3;x=t;let r=o,i=s;for(let t=0;t<y.length;t++){let a=y[t];a.enabled!==!1&&(a.render(e,i,r,n),a.needsSwap!==!1&&(r=i,i=i===s?c:s))}if(m!==e.outputColorSpace||h!==e.toneMapping){m=e.outputColorSpace,h=e.toneMapping,d.defines={},rr.getTransfer(m)===`srgb`&&(d.defines.SRGB_TRANSFER=``);let t=s1[h];t&&(d.defines[t]=``),d.needsUpdate=!0}d.uniforms.tDiffuse.value=r.texture,e.setRenderTarget(v),e.render(f,p),v=null,g=!1},this.isCompositing=function(){return g},this.dispose=function(){o.dispose(),s!==null&&s.dispose(),c!==null&&c.dispose(),l!==null&&l.dispose(),u.dispose(),d.dispose()}}var l1=new pr,u1=new lu(1,1),d1=new uu(1),f1=new gr,p1=new _r,m1=new su,h1=[],g1=[],_1=new Float32Array(16),v1=new Float32Array(9),y1=new Float32Array(4);function b1(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=h1[i];if(a===void 0&&(a=new Float32Array(i),h1[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function x1(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function S1(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function C1(e,t){let n=g1[t];n===void 0&&(n=new Int32Array(t),g1[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function w1(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function T1(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(x1(n,t))return;e.uniform2fv(this.addr,t),S1(n,t)}}function E1(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(x1(n,t))return;e.uniform3fv(this.addr,t),S1(n,t)}}function e0(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(x1(n,t))return;e.uniform4fv(this.addr,t),S1(n,t)}}function t0(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(x1(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),S1(n,t)}else{if(x1(n,r))return;y1.set(r),e.uniformMatrix2fv(this.addr,!1,y1),S1(n,r)}}function n0(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(x1(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),S1(n,t)}else{if(x1(n,r))return;v1.set(r),e.uniformMatrix3fv(this.addr,!1,v1),S1(n,r)}}function r0(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(x1(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),S1(n,t)}else{if(x1(n,r))return;_1.set(r),e.uniformMatrix4fv(this.addr,!1,_1),S1(n,r)}}function i0(e,t){let n=this.cache;t=Number(t),n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function a0(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(x1(n,t))return;e.uniform2iv(this.addr,t),S1(n,t)}}function o0(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(x1(n,t))return;e.uniform3iv(this.addr,t),S1(n,t)}}function s0(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(x1(n,t))return;e.uniform4iv(this.addr,t),S1(n,t)}}function c0(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function l0(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(x1(n,t))return;e.uniform2uiv(this.addr,t),S1(n,t)}}function u0(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(x1(n,t))return;e.uniform3uiv(this.addr,t),S1(n,t)}}function d0(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(x1(n,t))return;e.uniform4uiv(this.addr,t),S1(n,t)}}function f0(e){return e.version===0&&(e.compareFunction=519,e.needsUpdate=!0),e}function p0(e,t,n){let r=this.cache,i=n.allocateTextureUnit(),a;r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),a=this.type===e.SAMPLER_2D_SHADOW?f0(u1):l1,n.setTexture2D(t||a,i)}function m0(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||p1,i)}function h0(e,t,n){let r=this.cache,i=n.allocateTextureUnit(),a;r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),a=this.type===e.SAMPLER_CUBE_SHADOW?f0(d1):m1,n.setTextureCube(t||a,i)}function g0(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||f1,i)}function _0(e){switch(e){case 5126:return w1;case 35664:return T1;case 35665:return E1;case 35666:return e0;case 35674:return t0;case 35675:return n0;case 35676:return r0;case 5124:case 35670:return i0;case 35667:case 35671:return a0;case 35668:case 35672:return o0;case 35669:case 35673:return s0;case 5125:return c0;case 36294:return l0;case 36295:return u0;case 36296:return d0;case 35678:case 36198:case 36298:case 36306:case 35682:return p0;case 35679:case 36299:case 36307:return m0;case 35680:case 36300:case 36308:case 36293:return h0;case 36289:case 36303:case 36311:case 36292:return g0}}function v0(e,t){e.uniform1fv(this.addr,t)}function y0(e,t){let n=b1(t,this.size,2);e.uniform2fv(this.addr,n)}function b0(e,t){let n=b1(t,this.size,3);e.uniform3fv(this.addr,n)}function x0(e,t){let n=b1(t,this.size,4);e.uniform4fv(this.addr,n)}function S0(e,t){let n=b1(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function C0(e,t){let n=b1(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function w0(e,t){let n=b1(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function T0(e,t){e.uniform1iv(this.addr,t)}function E0(e,t){e.uniform2iv(this.addr,t)}function ev(e,t){e.uniform3iv(this.addr,t)}function tv(e,t){e.uniform4iv(this.addr,t)}function nv(e,t){e.uniform1uiv(this.addr,t)}function rv(e,t){e.uniform2uiv(this.addr,t)}function iv(e,t){e.uniform3uiv(this.addr,t)}function av(e,t){e.uniform4uiv(this.addr,t)}function ov(e,t,n){let r=this.cache,i=t.length,a=C1(n,i),o;x1(r,a)||(e.uniform1iv(this.addr,a),S1(r,a)),o=this.type===e.SAMPLER_2D_SHADOW?f0(u1):l1;for(let e=0;e!==i;++e)n.setTexture2D(t[e]||o,a[e])}function sv(e,t,n){let r=this.cache,i=t.length,a=C1(n,i);x1(r,a)||(e.uniform1iv(this.addr,a),S1(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||p1,a[e])}function cv(e,t,n){let r=this.cache,i=t.length,a=C1(n,i),o;x1(r,a)||(e.uniform1iv(this.addr,a),S1(r,a)),o=this.type===e.SAMPLER_CUBE_SHADOW?f0(d1):m1;for(let e=0;e!==i;++e)n.setTextureCube(t[e]||o,a[e])}function lv(e,t,n){let r=this.cache,i=t.length,a=C1(n,i);x1(r,a)||(e.uniform1iv(this.addr,a),S1(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||f1,a[e])}function uv(e){switch(e){case 5126:return v0;case 35664:return y0;case 35665:return b0;case 35666:return x0;case 35674:return S0;case 35675:return C0;case 35676:return w0;case 5124:case 35670:return T0;case 35667:case 35671:return E0;case 35668:case 35672:return ev;case 35669:case 35673:return tv;case 5125:return nv;case 36294:return rv;case 36295:return iv;case 36296:return av;case 35678:case 36198:case 36298:case 36306:case 35682:return ov;case 35679:case 36299:case 36307:return sv;case 35680:case 36300:case 36308:case 36293:return cv;case 36289:case 36303:case 36311:case 36292:return lv}}var dv=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=_0(t.type)}},fv=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=uv(t.type)}},pv=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},mv=/(\w+)(\])?(\[|\.)?/g;function hv(e,t){e.seq.push(t),e.map[t.id]=t}function gv(e,t,n){let r=e.name,i=r.length;for(mv.lastIndex=0;;){let a=mv.exec(r),o=mv.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){hv(n,l===void 0?new dv(s,e,t):new fv(s,e,t));break}{let e=n.map[s];e===void 0&&(e=new pv(s),hv(n,e)),n=e}}}var _v=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);gv(n,e.getUniformLocation(t,n.name),this)}let r=[],i=[];for(let t of this.seq)t.type===e.SAMPLER_2D_SHADOW||t.type===e.SAMPLER_CUBE_SHADOW||t.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(t):i.push(t);r.length>0&&(this.seq=r.concat(i))}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function vv(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var yv=37297,bv=0;function xv(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}var Sv=new W;function Cv(e){rr._getMatrix(Sv,rr.workingColorSpace,e);let t=`mat3( ${Sv.elements.map(e=>e.toFixed(4))} )`;switch(rr.getTransfer(e)){case xt:return[t,`LinearTransferOETF`];case St:return[t,`sRGBTransferOETF`];default:return z(`WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}function wv(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=(e.getShaderInfoLog(t)||``).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+xv(e.getShaderSource(t),r)}return i}var Tv={1:`Linear`,2:`Reinhard`,3:`Cineon`,4:`ACESFilmic`,6:`AgX`,7:`Neutral`,5:`Custom`},Ev=new U;function ey(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}function ty(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}function ny(e){return e!==``}function ry(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function iy(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var ay=/^[ \t]*#include +<([\w\d./]+)>/gm;function oy(e){return e.replace(ay,sy)}function sy(e,t){let n=J[t];if(n===void 0)throw Error(`THREE.WebGLProgram: Can not resolve #include <`+t+`>`);return oy(n)}var cy=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function ly(e){return e.replace(cy,uy)}function uy(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function dy(e){let t=`precision ${e.precision} float;
	precision ${e.precision} int;
	precision ${e.precision} sampler2D;
	precision ${e.precision} samplerCube;
	precision ${e.precision} sampler3D;
	precision ${e.precision} sampler2DArray;
	precision ${e.precision} sampler2DShadow;
	precision ${e.precision} samplerCubeShadow;
	precision ${e.precision} sampler2DArrayShadow;
	precision ${e.precision} isampler2D;
	precision ${e.precision} isampler3D;
	precision ${e.precision} isamplerCube;
	precision ${e.precision} isampler2DArray;
	precision ${e.precision} usampler2D;
	precision ${e.precision} usampler3D;
	precision ${e.precision} usamplerCube;
	precision ${e.precision} usampler2DArray;
	`;return e.precision===`highp`?t+=`
#define HIGH_PRECISION`:e.precision===`mediump`?t+=`
#define MEDIUM_PRECISION`:e.precision===`lowp`&&(t+=`
#define LOW_PRECISION`),t}var fy={1:`SHADOWMAP_TYPE_PCF`,3:`SHADOWMAP_TYPE_VSM`},py={302:`ENVMAP_MODE_REFRACTION`},my={0:`ENVMAP_BLENDING_MULTIPLY`,1:`ENVMAP_BLENDING_MIX`,2:`ENVMAP_BLENDING_ADD`};function hy(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=function(e){return fy[e.shadowMapType]||`SHADOWMAP_TYPE_BASIC`}(n),l=n.envMapPMREM===!0?`ENVMAP_TYPE_PMREM`:`ENVMAP_TYPE_CUBE`,u=n.envMap===!1?`ENVMAP_MODE_REFLECTION`:py[n.envMapMode]||`ENVMAP_MODE_REFLECTION`,d=n.envMap===!1?`ENVMAP_BLENDING_NONE`:my[n.combine]||`ENVMAP_BLENDING_NONE`,f=[n.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,n.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(ny).join(`
`),p=ey(a),m=i.createProgram(),h,g,_=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?((h=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(ny).join(`
`)).length>0&&(h+=`
`),(g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(ny).join(`
`)).length>0&&(g+=`
`)):(h=[dy(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+u:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.diffuseRoughnessMapUv?`#define DIFFUSE_ROUGHNESSMAP_UV `+n.diffuseRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexNormals?`#define HAS_NORMAL`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(ny).join(`
`),g=[dy(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+u:``,n.envMap?`#define `+d:``,n.envMapPMREM?`#define ENVMAP_MAX_LOD `+n.envMapMaxLod+`.0`:``,n.envMapPMREM?`#define ENVMAP_SIZE `+n.envMapSize+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.packedNormalMap?`#define USE_PACKED_NORMALMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughness?`#define USE_DIFFUSE_ROUGHNESS`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.retroreflection?`#define USE_RETROREFLECTION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor?`#define USE_COLOR`:``,n.vertexAlphas||n.batchingColor?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:J.tonemapping_pars_fragment,n.toneMapping===0?``:function(e,t){let n=Tv[t];return n===void 0?(z(`WebGLProgram: Unsupported toneMapping:`,t),`vec3 toneMapping( vec3 color ) { return LinearToneMapping( color ); }`):`vec3 toneMapping( vec3 color ) { return `+n+`ToneMapping( color ); }`}(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,J.colorspace_pars_fragment,function(e,t){let n=Cv(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( ${n[0]} * value.rgb, value.a ) );`,`}`].join(`
`)}(`linearToOutputTexel`,n.outputColorSpace),(rr.getLuminanceCoefficients(Ev),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${Ev.x.toFixed(4)}, ${Ev.y.toFixed(4)}, ${Ev.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(ny).join(`
`)),o=oy(o),o=ry(o,n),o=iy(o,n),s=oy(s),s=ry(s,n),s=iy(s,n),o=ly(o),s=ly(s),n.isRawShaderMaterial!==!0&&(_=`#version 300 es
`,h=[f,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+h,g=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+g);let v=_+h+o,y=_+g+s,b=vv(i,i.VERTEX_SHADER,v),x=vv(i,i.FRAGMENT_SHADER,y);i.attachShader(m,b),i.attachShader(m,x),n.index0AttributeName===void 0?n.hasPositionAttribute===!0&&i.bindAttribLocation(m,0,`position`):i.bindAttribLocation(m,0,n.index0AttributeName),i.linkProgram(m);function S(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(m)||``,r=i.getShaderInfoLog(b)||``,a=i.getShaderInfoLog(x)||``,o=n.trim(),s=r.trim(),c=a.trim(),l=!0,u=!0;if(i.getProgramParameter(m,i.LINK_STATUS)===!1){if(l=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,m,b,x);else{let e=wv(i,b,`vertex`),n=wv(i,x,`fragment`);B(`WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(m,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+o+`
`+e+`
`+n)}}else o===``?(s===``||c===``)&&(u=!1):z(`WebGLProgram: Program Info Log:`,o);u&&(t.diagnostics={runnable:l,programLog:o,vertexShader:{log:s,prefix:h},fragmentShader:{log:c,prefix:g}})}i.deleteShader(b),i.deleteShader(x),C=new _v(i,m),w=ty(i,m)}let C;this.getUniforms=function(){return C===void 0&&S(this),C};let w;this.getAttributes=function(){return w===void 0&&S(this),w};let T=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return T===!1&&(T=i.getProgramParameter(m,yv)),T},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(m),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=bv++,this.cacheKey=t,this.usedTimes=1,this.program=m,this.vertexShader=b,this.fragmentShader=x,this}var gy=0,_y=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(n)===!1&&(r.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new vy(e),t.set(e,n)),n}},vy=class{constructor(e){this.id=gy++,this.code=e,this.usedTimes=0}};function yy(e,t,n,r,i,a){let o=new ti,s=new _y,c=new Set,l=[],u=new Map,d=r.logarithmicDepthBuffer,f={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distance`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function p(e){return c.add(e),e===0?`uv`:`uv${e}`}function m(e,t){e.push(t.precision),e.push(t.outputColorSpace),e.push(t.envMapMode),e.push(t.envMapPMREM),e.push(t.envMapMaxLod),e.push(t.envMapSize),e.push(t.mapUv),e.push(t.alphaMapUv),e.push(t.lightMapUv),e.push(t.aoMapUv),e.push(t.bumpMapUv),e.push(t.normalMapUv),e.push(t.displacementMapUv),e.push(t.emissiveMapUv),e.push(t.metalnessMapUv),e.push(t.roughnessMapUv),e.push(t.anisotropyMapUv),e.push(t.clearcoatMapUv),e.push(t.clearcoatNormalMapUv),e.push(t.clearcoatRoughnessMapUv),e.push(t.diffuseRoughnessMapUv),e.push(t.iridescenceMapUv),e.push(t.iridescenceThicknessMapUv),e.push(t.sheenColorMapUv),e.push(t.sheenRoughnessMapUv),e.push(t.specularMapUv),e.push(t.specularColorMapUv),e.push(t.specularIntensityMapUv),e.push(t.transmissionMapUv),e.push(t.thicknessMapUv),e.push(t.combine),e.push(t.fogExp2),e.push(t.sizeAttenuation),e.push(t.morphTargetsCount),e.push(t.numSunLights),e.push(t.numDirLights),e.push(t.numPointLights),e.push(t.numSpotLights),e.push(t.numSpotLightMaps),e.push(t.numHemiLights),e.push(t.numRectAreaLights),e.push(t.numSunLightShadows),e.push(t.numDirLightShadows),e.push(t.numPointLightShadows),e.push(t.numSpotLightShadows),e.push(t.numSpotLightShadowsWithMaps),e.push(t.numLightProbeGrids),e.push(t.shadowMapType),e.push(t.toneMapping),e.push(t.numClippingPlanes),e.push(t.numClipIntersection),e.push(t.depthPacking)}function h(e,t){o.disableAll(),t.instancing&&o.enable(0),t.instancingColor&&o.enable(1),t.instancingMorph&&o.enable(2),t.matcap&&o.enable(3),t.envMap&&o.enable(4),t.normalMapObjectSpace&&o.enable(5),t.normalMapTangentSpace&&o.enable(6),t.clearcoat&&o.enable(7),t.iridescence&&o.enable(8),t.alphaTest&&o.enable(9),t.vertexColors&&o.enable(10),t.vertexAlphas&&o.enable(11),t.vertexUv1s&&o.enable(12),t.vertexUv2s&&o.enable(13),t.vertexUv3s&&o.enable(14),t.vertexTangents&&o.enable(15),t.anisotropy&&o.enable(16),t.alphaHash&&o.enable(17),t.batching&&o.enable(18),t.dispersion&&o.enable(19),t.retroreflection&&o.enable(24),t.diffuseRoughness&&o.enable(25),t.batchingColor&&o.enable(20),t.gradientMap&&o.enable(21),t.packedNormalMap&&o.enable(22),t.vertexNormals&&o.enable(23),e.push(o.mask),o.disableAll(),t.fog&&o.enable(0),t.useFog&&o.enable(1),t.flatShading&&o.enable(2),t.logarithmicDepthBuffer&&o.enable(3),t.reversedDepthBuffer&&o.enable(4),t.skinning&&o.enable(5),t.morphTargets&&o.enable(6),t.morphNormals&&o.enable(7),t.morphColors&&o.enable(8),t.premultipliedAlpha&&o.enable(9),t.shadowMapEnabled&&o.enable(10),t.doubleSided&&o.enable(11),t.flipSided&&o.enable(12),t.useDepthPacking&&o.enable(13),t.dithering&&o.enable(14),t.transmission&&o.enable(15),t.sheen&&o.enable(16),t.opaque&&o.enable(17),t.pointsUvs&&o.enable(18),t.decodeVideoTexture&&o.enable(19),t.decodeVideoTextureEmissive&&o.enable(20),t.alphaToCoverage&&o.enable(21),t.numLightProbeGrids>0&&o.enable(22),t.hasPositionAttribute&&o.enable(23),e.push(o.mask)}return{getParameters:function(i,o,l,u,m,h){var g;let _=u.fog,v=m.geometry,y=i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial?u.environment:null,b=i.isMeshStandardMaterial||i.isMeshLambertMaterial&&!i.envMap||i.isMeshPhongMaterial&&!i.envMap,x=t.get(i.envMap||y,b),S=f[i.type],C=r.precision;i.precision!==null&&(C=r.getMaxPrecision(i.precision))!==i.precision&&z(`WebGLProgram.getParameters:`,i.precision,`not supported, using`,C,`instead.`);let w=v.morphAttributes.position||v.morphAttributes.normal||v.morphAttributes.color,T=w===void 0?0:w.length,E=0,D,O,k,A;if(v.morphAttributes.position!==void 0&&(E=1),v.morphAttributes.normal!==void 0&&(E=2),v.morphAttributes.color!==void 0&&(E=3),S){let e=o_[S];D=e.vertexShader,O=e.fragmentShader}else{D=i.vertexShader,O=i.fragmentShader;let e=s.getVertexShaderStage(i),t=s.getFragmentShaderStage(i);s.update(i,e,t),k=e.id,A=t.id}let j=e.getRenderTarget(),M=e.state.buffers.depth.getReversed(),N=m.isInstancedMesh===!0,ee=m.isBatchedMesh===!0,P=!!i.map,te=!!i.matcap,ne=!!x,re=ne&&x.isPMREMTexture===!0,ie=!!i.aoMap,ae=!!i.lightMap,oe=!!i.bumpMap&&i.wireframe===!1,se=!!i.normalMap,ce=!!i.displacementMap,le=!!i.emissiveMap,ue=!!i.metalnessMap,de=!!i.roughnessMap,fe=i.anisotropy>0,pe=i.clearcoat>0,me=i.diffuseRoughness>0,he=i.dispersion>0,ge=i.retroreflectivity>0,_e=i.iridescence>0,ve=i.sheen>0,ye=i.transmission>0,be=fe&&!!i.anisotropyMap,xe=pe&&!!i.clearcoatMap,Se=pe&&!!i.clearcoatNormalMap,Ce=pe&&!!i.clearcoatRoughnessMap,we=me&&!!i.diffuseRoughnessMap,Te=_e&&!!i.iridescenceMap,Ee=_e&&!!i.iridescenceThicknessMap,et=ve&&!!i.sheenColorMap,tt=ve&&!!i.sheenRoughnessMap,nt=!!i.specularMap,rt=!!i.specularColorMap,it=!!i.specularIntensityMap,at=ye&&!!i.transmissionMap,ot=ye&&!!i.thicknessMap,st=!!i.gradientMap,F=!!i.alphaMap,ct=i.alphaTest>0,lt=!!i.alphaHash,ut=!!i.extensions,I=0;i.toneMapped&&(j===null||j.isXRRenderTarget===!0)&&(I=e.toneMapping);let dt=re?x.isCompressedCubeTexture?x.image[0].mipmaps:x.mipmaps:null,L={shaderID:S,shaderType:i.type,shaderName:i.name,vertexShader:D,fragmentShader:O,defines:i.defines,customVertexShaderID:k,customFragmentShaderID:A,isRawShaderMaterial:i.isRawShaderMaterial===!0,glslVersion:i.glslVersion,precision:C,batching:ee,batchingColor:ee&&m._colorsTexture!==null,instancing:N,instancingColor:N&&m.instanceColor!==null,instancingMorph:N&&m.morphTexture!==null,outputColorSpace:j===null?e.outputColorSpace:j.isXRRenderTarget===!0?j.texture.colorSpace:rr.workingColorSpace,alphaToCoverage:!!i.alphaToCoverage,map:P,matcap:te,envMap:ne,envMapMode:ne&&x.mapping,envMapPMREM:re,envMapMaxLod:re?dt.length-1:null,envMapSize:re?dt[0].width:null,aoMap:ie,lightMap:ae,bumpMap:oe,normalMap:se,displacementMap:ce,emissiveMap:le,normalMapObjectSpace:se&&i.normalMapType===1,normalMapTangentSpace:se&&i.normalMapType===0,packedNormalMap:se&&i.normalMapType===0&&((g=i.normalMap.format)===1030||g===37490||g===36285),metalnessMap:ue,roughnessMap:de,anisotropy:fe,anisotropyMap:be,clearcoat:pe,clearcoatMap:xe,clearcoatNormalMap:Se,clearcoatRoughnessMap:Ce,diffuseRoughness:me,diffuseRoughnessMap:we,dispersion:he,retroreflection:ge,iridescence:_e,iridescenceMap:Te,iridescenceThicknessMap:Ee,sheen:ve,sheenColorMap:et,sheenRoughnessMap:tt,specularMap:nt,specularColorMap:rt,specularIntensityMap:it,transmission:ye,transmissionMap:at,thicknessMap:ot,gradientMap:st,opaque:i.transparent===!1&&i.blending===1&&i.alphaToCoverage===!1,alphaMap:F,alphaTest:ct,alphaHash:lt,combine:i.combine,mapUv:P&&p(i.map.channel),aoMapUv:ie&&p(i.aoMap.channel),lightMapUv:ae&&p(i.lightMap.channel),bumpMapUv:oe&&p(i.bumpMap.channel),normalMapUv:se&&p(i.normalMap.channel),displacementMapUv:ce&&p(i.displacementMap.channel),emissiveMapUv:le&&p(i.emissiveMap.channel),metalnessMapUv:ue&&p(i.metalnessMap.channel),roughnessMapUv:de&&p(i.roughnessMap.channel),anisotropyMapUv:be&&p(i.anisotropyMap.channel),clearcoatMapUv:xe&&p(i.clearcoatMap.channel),clearcoatNormalMapUv:Se&&p(i.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:Ce&&p(i.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:we&&p(i.diffuseRoughnessMap.channel),iridescenceMapUv:Te&&p(i.iridescenceMap.channel),iridescenceThicknessMapUv:Ee&&p(i.iridescenceThicknessMap.channel),sheenColorMapUv:et&&p(i.sheenColorMap.channel),sheenRoughnessMapUv:tt&&p(i.sheenRoughnessMap.channel),specularMapUv:nt&&p(i.specularMap.channel),specularColorMapUv:rt&&p(i.specularColorMap.channel),specularIntensityMapUv:it&&p(i.specularIntensityMap.channel),transmissionMapUv:at&&p(i.transmissionMap.channel),thicknessMapUv:ot&&p(i.thicknessMap.channel),alphaMapUv:F&&p(i.alphaMap.channel),vertexTangents:!!v.attributes.tangent&&(se||fe),vertexNormals:!!v.attributes.normal,vertexColors:i.vertexColors,vertexAlphas:i.vertexColors===!0&&!!v.attributes.color&&v.attributes.color.itemSize===4,pointsUvs:m.isPoints===!0&&!!v.attributes.uv&&(P||F),fog:!!_,useFog:i.fog===!0,fogExp2:!!_&&_.isFogExp2,flatShading:i.wireframe===!1&&(i.flatShading===!0||v.attributes.normal===void 0&&se===!1&&(i.isMeshLambertMaterial||i.isMeshPhongMaterial||i.isMeshStandardMaterial||i.isMeshPhysicalMaterial)),sizeAttenuation:i.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:M,skinning:m.isSkinnedMesh===!0,hasPositionAttribute:v.attributes.position!==void 0,morphTargets:v.morphAttributes.position!==void 0,morphNormals:v.morphAttributes.normal!==void 0,morphColors:v.morphAttributes.color!==void 0,morphTargetsCount:T,morphTextureStride:E,numSunLights:o.sun.length,numDirLights:o.directional.length,numPointLights:o.point.length,numSpotLights:o.spot.length,numSpotLightMaps:o.spotLightMap.length,numRectAreaLights:o.rectArea.length,numHemiLights:o.hemi.length,numSunLightShadows:o.sunShadowMap.length,numDirLightShadows:o.directionalShadowMap.length,numPointLightShadows:o.pointShadowMap.length,numSpotLightShadows:o.spotShadowMap.length,numSpotLightShadowsWithMaps:o.numSpotLightShadowsWithMaps,numLightProbeGrids:h.filter(e=>e.texture!==null).length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:i.dithering,shadowMapEnabled:e.shadowMap.enabled&&l.length>0,shadowMapType:e.shadowMap.type,toneMapping:I,decodeVideoTexture:P&&i.map.isVideoTexture===!0&&rr.getTransfer(i.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:le&&i.emissiveMap.isVideoTexture===!0&&rr.getTransfer(i.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:i.premultipliedAlpha,doubleSided:i.side===2,flipSided:i.side===1,useDepthPacking:i.depthPacking>=0,depthPacking:i.depthPacking||0,index0AttributeName:i.index0AttributeName,extensionClipCullDistance:ut&&i.extensions.clipCullDistance===!0&&n.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(ut&&i.extensions.multiDraw===!0||ee)&&n.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:n.has(`KHR_parallel_shader_compile`),customProgramCacheKey:i.customProgramCacheKey()};return L.vertexUv1s=c.has(1),L.vertexUv2s=c.has(2),L.vertexUv3s=c.has(3),c.clear(),L},getProgramCacheKey:function(e){let t=[];if(e.shaderID?t.push(e.shaderID):(t.push(e.customVertexShaderID),t.push(e.customFragmentShaderID)),e.defines!==void 0)for(let n in e.defines)t.push(n),t.push(e.defines[n]);return e.isRawShaderMaterial===!1&&(m(t,e),h(t,e)),t.push(e.customProgramCacheKey),t.join()},getUniforms:function(e){let t=f[e.type],n;if(t){let e=o_[t];n=lp.clone(e.uniforms)}else n=e.uniforms;return n},acquireProgram:function(t,n){let r=u.get(n);return r===void 0?(r=new hy(e,n,t,i),l.push(r),u.set(n,r)):++r.usedTimes,r},releaseProgram:function(e){if(--e.usedTimes===0){let t=l.indexOf(e);l[t]=l[l.length-1],l.pop(),u.delete(e.cacheKey),e.destroy()}},releaseShaderCache:function(e){s.remove(e)},programs:l,dispose:function(){s.dispose()}}}function by(){let e=new WeakMap;return{has:function(t){return e.has(t)},get:function(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n},remove:function(t){e.delete(t)},update:function(t,n,r){e.get(t)[n]=r},dispose:function(){e=new WeakMap}}}function xy(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.materialVariant===t.materialVariant?e.z===t.z?e.id-t.id:e.z-t.z:e.materialVariant-t.materialVariant:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function Sy(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function Cy(){let e=[],t=0,n=[],r=[],i=[];function a(e){let t=0;return e.isInstancedMesh&&(t+=2),e.isSkinnedMesh&&(t+=1),t}function o(n,r,i,o,s,c){let l=e[t];return l===void 0?(l={id:n.id,object:n,geometry:r,material:i,materialVariant:a(n),groupOrder:o,renderOrder:n.renderOrder,z:s,group:c},e[t]=l):(l.id=n.id,l.object=n,l.geometry=r,l.material=i,l.materialVariant=a(n),l.groupOrder=o,l.renderOrder=n.renderOrder,l.z=s,l.group=c),t++,l}return{opaque:n,transmissive:r,transparent:i,init:function(){t=0,n.length=0,r.length=0,i.length=0},push:function(e,t,a,s,c,l,u){u.reversedDepth===!0&&(c=-c);let d=o(e,t,a,s,c,l);a.transmission>0?r.push(d):a.transparent===!0?i.push(d):n.push(d)},unshift:function(e,t,a,s,c,l){let u=o(e,t,a,s,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)},finish:function(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}},sort:function(e,t){n.length>1&&n.sort(e||xy),r.length>1&&r.sort(t||Sy),i.length>1&&i.sort(t||Sy)}}}function wy(){let e=new WeakMap;return{get:function(t,n){let r=e.get(t),i;return r===void 0?(i=new Cy,e.set(t,[i])):n>=r.length?(i=new Cy,r.push(i)):i=r[n],i},dispose:function(){e=new WeakMap}}}function Ty(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={direction:new U,color:new q};break;case`SpotLight`:n={position:new U,direction:new U,color:new q,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new U,color:new q,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new U,skyColor:new q,groundColor:new q};break;case`RectAreaLight`:n={color:new q,position:new U,halfWidth:new U,halfHeight:new U}}return e[t.id]=n,n}}}function Ey(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new H};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new H,shadowCameraNear:1,shadowCameraFar:1e3}}return e[t.id]=n,n}}}var e2=0;function t2(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function n2(e){let t=new Ty,n=Ey(),r={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1},ambient:[0,0,0],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0},i=new U,a=new K,o=new K;return{setup:function(i){let a=0,o=0,s=0,c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0,b=0;i.sort(t2);for(let e=0,x=i.length;e<x;e++){let x=i[e],S=x.color,C=x.intensity,w=x.distance,T=null;if(x.shadow&&x.shadow.map&&(T=x.shadow.map.texture.format===1030?x.shadow.map.texture:x.shadow.map.depthTexture||x.shadow.map.texture),x.isAmbientLight)a+=S.r*C,o+=S.g*C,s+=S.b*C;else if(x.isSunLight){let e=t.get(x);if(e.color.copy(x.color).multiplyScalar(x.intensity),x.castShadow){let e=x.shadow,t=n.get(x);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize.copy(e.mapSize).multiply(e.getFrameExtents()),r.sunShadow[l]=t,r.sunShadowMap[l]=T;let i=e.getViewportCount();for(let t=0;t<i;t++)r.sunShadowMatrix[u+t]=e.getMatrix(t),r.sunShadowCascade[u+t]=e._cascadeData[t];u+=i,l++}r.sun[c]=e,c++}else if(x.isDirectionalLight){let e=t.get(x);if(e.color.copy(x.color).multiplyScalar(x.intensity),x.castShadow){let e=x.shadow,t=n.get(x);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[d]=t,r.directionalShadowMap[d]=T,r.directionalShadowMatrix[d]=x.shadow.matrix,g++}r.directional[d]=e,d++}else if(x.isSpotLight){let e=t.get(x);e.position.setFromMatrixPosition(x.matrixWorld),e.color.copy(S).multiplyScalar(C),e.distance=w,e.coneCos=Math.cos(x.angle),e.penumbraCos=Math.cos(x.angle*(1-x.penumbra)),e.decay=x.decay,r.spot[p]=e;let i=x.shadow;if(x.map&&(r.spotLightMap[y]=x.map,y++,i.updateMatrices(x),x.castShadow&&b++),r.spotLightMatrix[p]=i.matrix,x.castShadow){let e=n.get(x);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[p]=e,r.spotShadowMap[p]=T,v++}p++}else if(x.isRectAreaLight){let e=t.get(x);e.color.copy(S).multiplyScalar(C),e.halfWidth.set(x.width*.5,0,0),e.halfHeight.set(0,x.height*.5,0),r.rectArea[m]=e,m++}else if(x.isPointLight){let e=t.get(x);if(e.color.copy(x.color).multiplyScalar(x.intensity),e.distance=x.distance,e.decay=x.decay,x.castShadow){let e=x.shadow,t=n.get(x);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[f]=t,r.pointShadowMap[f]=T,r.pointShadowMatrix[f]=x.shadow.matrix,_++}r.point[f]=e,f++}else if(x.isHemisphereLight){let e=t.get(x);e.skyColor.copy(x.color).multiplyScalar(C),e.groundColor.copy(x.groundColor).multiplyScalar(C),r.hemi[h]=e,h++}}m>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=Y.LTC_FLOAT_1,r.rectAreaLTC2=Y.LTC_FLOAT_2):(r.rectAreaLTC1=Y.LTC_HALF_1,r.rectAreaLTC2=Y.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let x=r.hash;(x.sunLength!==c||x.directionalLength!==d||x.pointLength!==f||x.spotLength!==p||x.rectAreaLength!==m||x.hemiLength!==h||x.numSunShadows!==l||x.numDirectionalShadows!==g||x.numPointShadows!==_||x.numSpotShadows!==v||x.numSpotMaps!==y)&&(r.sun.length=c,r.directional.length=d,r.spot.length=p,r.rectArea.length=m,r.point.length=f,r.hemi.length=h,r.sunShadow.length=l,r.sunShadowMap.length=l,r.sunShadowMatrix.length=u,r.sunShadowCascade.length=u,r.directionalShadow.length=g,r.directionalShadowMap.length=g,r.directionalShadowMatrix.length=g,r.pointShadow.length=_,r.pointShadowMap.length=_,r.pointShadowMatrix.length=_,r.spotShadow.length=v,r.spotShadowMap.length=v,r.spotLightMatrix.length=v+y-b,r.spotLightMap.length=y,r.numSpotLightShadowsWithMaps=b,x.sunLength=c,x.directionalLength=d,x.pointLength=f,x.spotLength=p,x.rectAreaLength=m,x.hemiLength=h,x.numSunShadows=l,x.numDirectionalShadows=g,x.numPointShadows=_,x.numSpotShadows=v,x.numSpotMaps=y,r.version=e2++)},setupView:function(e,t){let n=0,s=0,c=0,l=0,u=0,d=0,f=t.matrixWorldInverse;for(let t=0,p=e.length;t<p;t++){let p=e[t];if(p.isSunLight){let e=r.sun[n];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),n++}else if(p.isDirectionalLight){let e=r.directional[s];e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),s++}else if(p.isSpotLight){let e=r.spot[l];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),l++}else if(p.isRectAreaLight){let e=r.rectArea[u];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),o.identity(),a.copy(p.matrixWorld),a.premultiply(f),o.extractRotation(a),e.halfWidth.set(p.width*.5,0,0),e.halfHeight.set(0,p.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),u++}else if(p.isPointLight){let e=r.point[c];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),c++}else if(p.isHemisphereLight){let e=r.hemi[d];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),d++}}},state:r}}function r2(e){let t=new n2(e),n=[],r=[],i=[],a={lightsArray:n,shadowsArray:r,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:function(e){a.camera=e,n.length=0,r.length=0,i.length=0},state:a,setupLights:function(){t.setup(n),i.sort((e,t)=>e.priority-t.priority||e.id-t.id)},setupLightsView:function(e){t.setupView(n,e)},pushLight:function(e){e.isLightProbeGrid?i.push(e):n.push(e)},pushShadow:function(e){r.push(e)}}}function i2(e){let t=new WeakMap;return{get:function(n,r=0){let i=t.get(n),a;return i===void 0?(a=new r2(e),t.set(n,[a])):r>=i.length?(a=new r2(e),i.push(a)):a=i[r],a},dispose:function(){t=new WeakMap}}}var a2=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,o2=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = textureLod( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution, 0.0 ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = textureLod( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution, 0.0 ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,s2=[new U(1,0,0),new U(-1,0,0),new U(0,1,0),new U(0,-1,0),new U(0,0,1),new U(0,0,-1)],c2=[new U(0,-1,0),new U(0,-1,0),new U(0,0,1),new U(0,0,-1),new U(0,-1,0),new U(0,-1,0)],l2=new K,u2=new U,d2=new U;function f2(e,t,n){let r=new ul,i=new H,a=new H,o=new G,s=new _p,c=new vp,l={},u=n.maxTextureSize,f={0:1,1:0,2:2},p=new fp({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new H},radius:{value:4}},vertexShader:a2,fragmentShader:o2}),h=p.clone();h.defines.HORIZONTAL_PASS=1;let g=new es;g.setAttribute(`position`,new lo(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let _=new sc(g,p),v=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let y=this.type;this.render=function(t,n,s){if(v.enabled===!1||v.autoUpdate===!1&&v.needsUpdate===!1||t.length===0)return;this.type===2&&(z(`WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.`),this.type=1);let c=e.getRenderTarget(),l=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),p=e.state;p.setBlending(0),p.buffers.depth.getReversed()===!0?p.buffers.color.setClear(0,0,0,0):p.buffers.color.setClear(1,1,1,1),p.buffers.depth.setTest(!0),p.setScissorTest(!1);let h=y!==this.type;h&&n.traverse(function(e){e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.needsUpdate=!0):e.material.needsUpdate=!0)});for(let c=0,l=t.length;c<l;c++){let l=t[c],f=l.shadow;if(f===void 0){z(`WebGLShadowMap:`,l,`has no shadow.`);continue}if(f.autoUpdate===!1&&f.needsUpdate===!1)continue;i.copy(f.mapSize);let g=f.getFrameExtents();i.multiply(g),a.copy(f.mapSize),(i.x>u||i.y>u)&&(i.x>u&&(a.x=Math.floor(u/g.x),i.x=a.x*g.x,f.mapSize.x=a.x),i.y>u&&(a.y=Math.floor(u/g.y),i.y=a.y*g.y,f.mapSize.y=a.y));let _=e.state.buffers.depth.getReversed();if(f.camera._reversedDepth=_,f.map===null||h===!0){if(f.map!==null&&(f.map.depthTexture!==null&&(f.map.depthTexture.dispose(),f.map.depthTexture=null),f.map.dispose()),this.type===3){if(l.isPointLight){z(`WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.`);continue}f.map=new hr(i.x,i.y,{format:ne,type:w,minFilter:m,magFilter:m,generateMipmaps:!1}),f.map.texture.name=l.name+`.shadowMap`,f.map.depthTexture=new lu(i.x,i.y,C),f.map.depthTexture.name=l.name+`.shadowMapDepth`,f.map.depthTexture.format=N,f.map.depthTexture.compareFunction=null,f.map.depthTexture.minFilter=d,f.map.depthTexture.magFilter=d}else l.isPointLight?(f.map=new Sg(i.x),f.map.depthTexture=new uu(i.x,S)):(f.map=new hr(i.x,i.y),f.map.depthTexture=new lu(i.x,i.y,S)),f.map.depthTexture.name=l.name+`.shadowMap`,f.map.depthTexture.format=N,this.type===1?(f.map.depthTexture.compareFunction=_?518:515,f.map.depthTexture.minFilter=m,f.map.depthTexture.magFilter=m):(f.map.depthTexture.compareFunction=null,f.map.depthTexture.minFilter=d,f.map.depthTexture.magFilter=d);f.camera.updateProjectionMatrix()}f.map.isWebGLCubeRenderTarget!==!0&&(f.map.width!==i.x||f.map.height!==i.y)&&f.map.setSize(i.x,i.y);let v=f.map.isWebGLCubeRenderTarget?6:f.getViewportCount();l.isPointLight!==!0&&f.updateMatrices(l,s);let y=f.camera.layers.mask&0xfffffffe?f.camera.layers:s.layers;for(let t=0;t<v;t++){let i=f.getCamera(t);if(l.isPointLight){let e=f.camera,n=f.matrix,r=l.distance||e.far;r!==e.far&&(e.far=r,e.updateProjectionMatrix()),u2.setFromMatrixPosition(l.matrixWorld),e.position.copy(u2),d2.copy(e.position),d2.add(s2[t]),e.up.copy(c2[t]),e.lookAt(d2),e.updateMatrixWorld(),n.makeTranslation(-u2.x,-u2.y,-u2.z),l2.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),f._frustum.setFromProjectionMatrix(l2,e.coordinateSystem,e.reversedDepth)}if(f.map.isWebGLCubeRenderTarget)e.setRenderTarget(f.map,t),e.clear();else{t===0&&(e.setRenderTarget(f.map),e.clear());let n=f.getViewport(t);o.set(a.x*n.x,a.y*n.y,a.x*n.z,a.y*n.w),p.viewport(o)}r=f.getFrustum(t),T(n,s,i,l,y,this.type)}f.isPointLightShadow!==!0&&this.type===3&&b(f,s),f.needsUpdate=!1}y=this.type,v.needsUpdate=!1,e.setRenderTarget(c,l,f)};function b(n,r){let a=t.update(_);p.defines.VSM_SAMPLES!==n.blurSamples&&(p.defines.VSM_SAMPLES=n.blurSamples,h.defines.VSM_SAMPLES=n.blurSamples,p.needsUpdate=!0,h.needsUpdate=!0),n.mapPass===null?n.mapPass=new hr(i.x,i.y,{format:ne,type:w}):(n.mapPass.width!==n.map.width||n.mapPass.height!==n.map.height)&&n.mapPass.setSize(n.map.width,n.map.height),p.uniforms.shadow_pass.value=n.map.depthTexture,p.uniforms.resolution.value.set(n.map.width,n.map.height),p.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,a,p,_,null),h.uniforms.shadow_pass.value=n.mapPass.texture,h.uniforms.resolution.value.set(n.map.width,n.map.height),h.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,a,h,_,null)}function x(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?c:s,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0||n.alphaToCoverage===!0){let e=a.uuid,t=n.uuid,r=l[e];r===void 0&&(r={},l[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,E)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?f[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaToCoverage===!0?.5:n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function T(n,i,a,o,s,c){if(n.visible===!1)return;if(n.layers.test(s)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&c===3)&&(!n.frustumCulled||n.intersectsFrustum(r))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let r=t.update(n),s=n.material;if(Array.isArray(s)){let t=r.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=s[u.materialIndex];if(d&&d.visible){let t=x(n,d,o,c);n.onBeforeShadow(e,n,i,a,r,t,u),e.renderBufferDirect(a,null,r,t,n,u),n.onAfterShadow(e,n,i,a,r,t,u)}}}else if(s.visible){let t=x(n,s,o,c);n.onBeforeShadow(e,n,i,a,r,t,null),e.renderBufferDirect(a,null,r,t,n,null),n.onAfterShadow(e,n,i,a,r,t,null)}}let l=n.children;for(let e=0,t=l.length;e<t;e++)T(l[e],i,a,o,s,c)}function E(e){e.target.removeEventListener(`dispose`,E);for(let t in l){let n=l[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}function p2(e,t){let n=new function(){let t=!1,n=new G,r=null,i=new G(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}},r=new function(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let n=t.get(`EXT_clip_control`);e?n.clipControlEXT(n.LOWER_LEFT_EXT,n.ZERO_TO_ONE_EXT):n.clipControlEXT(n.LOWER_LEFT_EXT,n.NEGATIVE_ONE_TO_ONE_EXT),r=e;let i=o;o=null,this.setClear(i)}},getReversed:function(){return r},setTest:function(t){t?oe(e.DEPTH_TEST):se(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=un[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(o=t,r&&(t=1-t),e.clearDepth(t))},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}},i=new function(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?oe(e.STENCIL_TEST):se(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}},a={},o=new WeakMap,s={},c={},l={},u=new WeakMap,d=[],f=null,p=!1,m=null,h=null,g=null,_=null,v=null,y=null,b=null,x=new q(0,0,0),S=0,C=!1,w=null,T=null,E=null,D=null,O=null,k=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),A=!1,j=0,M=e.getParameter(e.VERSION);M.indexOf(`WebGL`)===-1?M.indexOf(`OpenGL ES`)!==-1&&(j=parseFloat(/^OpenGL ES (\d)/.exec(M)[1]),A=j>=2):(j=parseFloat(/^WebGL (\d)/.exec(M)[1]),A=j>=1);let N=null,ee={},P=e.getParameter(e.SCISSOR_BOX),te=e.getParameter(e.VIEWPORT),ne=new G().fromArray(P),re=new G().fromArray(te);function ie(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let ae={};ae[e.TEXTURE_2D]=ie(e.TEXTURE_2D,e.TEXTURE_2D,1),ae[e.TEXTURE_CUBE_MAP]=ie(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),ae[e.TEXTURE_2D_ARRAY]=ie(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),ae[e.TEXTURE_3D]=ie(e.TEXTURE_3D,e.TEXTURE_3D,1,1),n.setClear(0,0,0,1),r.setClear(1),i.setClear(0),oe(e.DEPTH_TEST),r.setFunc(3),de(!1),fe(1),oe(e.CULL_FACE),ue(0);function oe(t){s[t]!==!0&&(e.enable(t),s[t]=!0)}function se(t){s[t]!==!1&&(e.disable(t),s[t]=!1)}let ce={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};ce[103]=e.MIN,ce[104]=e.MAX;let le={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function ue(t,n,r,i,a,o,s,c,l,u){if(t===0)p===!0&&(se(e.BLEND),p=!1);else if(p===!1&&(oe(e.BLEND),p=!0),t!==5){if(t!==m||u!==C){if((h!==100||v!==100)&&(e.blendEquation(e.FUNC_ADD),h=100,v=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:B(`WebGLState: Invalid blending: `,t)}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case 3:B(`WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true`);break;case 4:B(`WebGLState: MultiplyBlending requires material.premultipliedAlpha = true`);break;default:B(`WebGLState: Invalid blending: `,t)}g=null,_=null,y=null,b=null,x.set(0,0,0),S=0,m=t,C=u}}else a||=n,o||=r,s||=i,(n!==h||a!==v)&&(e.blendEquationSeparate(ce[n],ce[a]),h=n,v=a),(r!==g||i!==_||o!==y||s!==b)&&(e.blendFuncSeparate(le[r],le[i],le[o],le[s]),g=r,_=i,y=o,b=s),(c.equals(x)===!1||l!==S)&&(e.blendColor(c.r,c.g,c.b,l),x.copy(c),S=l),m=t,C=!1}function de(t){w!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),w=t)}function fe(t){t===0?se(e.CULL_FACE):(oe(e.CULL_FACE),t!==T&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),T=t}function pe(t,n,i){t?(oe(e.POLYGON_OFFSET_FILL),(D!==n||O!==i)&&(D=n,O=i,r.getReversed()&&(n=-n,i=-i),e.polygonOffset(n,i))):se(e.POLYGON_OFFSET_FILL)}return{buffers:{color:n,depth:r,stencil:i},enable:oe,disable:se,bindFramebuffer:function(t,n){return t===e.FRAMEBUFFER?l[e.DRAW_FRAMEBUFFER]===n&&l[e.READ_FRAMEBUFFER]===n?!1:(e.bindFramebuffer(e.FRAMEBUFFER,n),l[e.DRAW_FRAMEBUFFER]=n,l[e.READ_FRAMEBUFFER]=n,!0):l[t]!==n&&(e.bindFramebuffer(t,n),l[t]=n,!0)},getBoundFramebuffer:function(t){return t===e.FRAMEBUFFER&&(t=e.DRAW_FRAMEBUFFER),l[t]||null},drawBuffers:function(t,n){let r=d,i=!1;if(t){(r=u.get(n))===void 0&&(r=[],u.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)},useProgram:function(t){return f!==t&&(e.useProgram(t),f=t,!0)},setBlending:ue,setMaterial:function(t,a){t.side===2?se(e.CULL_FACE):oe(e.CULL_FACE);let o=t.side===1;a&&(o=!o),de(o),t.blending===1&&t.transparent===!1?ue(0):ue(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),r.setFunc(t.depthFunc),r.setTest(t.depthTest),r.setMask(t.depthWrite),n.setMask(t.colorWrite);let s=t.stencilWrite;i.setTest(s),s&&(i.setMask(t.stencilWriteMask),i.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),i.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),pe(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?oe(e.SAMPLE_ALPHA_TO_COVERAGE):se(e.SAMPLE_ALPHA_TO_COVERAGE)},setFlipSided:de,setCullFace:fe,setLineWidth:function(t){t!==E&&(A&&e.lineWidth(t),E=t)},setPolygonOffset:pe,setScissorTest:function(t){t?oe(e.SCISSOR_TEST):se(e.SCISSOR_TEST)},activeTexture:function(t){t===void 0&&(t=e.TEXTURE0+k-1),N!==t&&(e.activeTexture(t),N=t)},bindTexture:function(t,n,r){r===void 0&&(r=N===null?e.TEXTURE0+k-1:N);let i=ee[r];i===void 0&&(i={type:void 0,texture:void 0},ee[r]=i),(i.type!==t||i.texture!==n)&&(N!==r&&(e.activeTexture(r),N=r),e.bindTexture(t,n||ae[t]),i.type=t,i.texture=n)},unbindTexture:function(){let t=ee[N];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)},compressedTexImage2D:function(){try{e.compressedTexImage2D(...arguments)}catch(e){B(`WebGLState:`,e)}},compressedTexImage3D:function(){try{e.compressedTexImage3D(...arguments)}catch(e){B(`WebGLState:`,e)}},texImage2D:function(){try{e.texImage2D(...arguments)}catch(e){B(`WebGLState:`,e)}},texImage3D:function(){try{e.texImage3D(...arguments)}catch(e){B(`WebGLState:`,e)}},pixelStorei:function(t,n){c[t]!==n&&(e.pixelStorei(t,n),c[t]=n)},getParameter:function(t){return c[t]===void 0?e.getParameter(t):c[t]},updateUBOMapping:function(t,n){let r=o.get(n);r===void 0&&(r=new WeakMap,o.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),e.uniformBlockBinding(n,i,i),r.set(t,i))},uniformBlockBinding:function(t,n,r){let i=o.get(n).get(t);a[i]!==r&&(e.bindBufferBase(e.UNIFORM_BUFFER,i,r),a[i]=r)},texStorage2D:function(){try{e.texStorage2D(...arguments)}catch(e){B(`WebGLState:`,e)}},texStorage3D:function(){try{e.texStorage3D(...arguments)}catch(e){B(`WebGLState:`,e)}},texSubImage2D:function(){try{e.texSubImage2D(...arguments)}catch(e){B(`WebGLState:`,e)}},texSubImage3D:function(){try{e.texSubImage3D(...arguments)}catch(e){B(`WebGLState:`,e)}},compressedTexSubImage2D:function(){try{e.compressedTexSubImage2D(...arguments)}catch(e){B(`WebGLState:`,e)}},compressedTexSubImage3D:function(){try{e.compressedTexSubImage3D(...arguments)}catch(e){B(`WebGLState:`,e)}},scissor:function(t){ne.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),ne.copy(t))},viewport:function(t){re.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),re.copy(t))},reset:function(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),r.setReversed(!1),e.clearDepth(1),e.stencilMask(0xffffffff),e.stencilFunc(e.ALWAYS,0,0xffffffff),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),s={},c={},N=null,ee={},l={},a={},u=new WeakMap,d=[],f=null,p=!1,m=null,h=null,g=null,_=null,v=null,y=null,b=null,x=new q(0,0,0),S=0,C=!1,w=null,T=null,E=null,D=null,O=null,ne.set(0,0,e.canvas.width,e.canvas.height),re.set(0,0,e.canvas.width,e.canvas.height),n.reset(),r.reset(),i.reset()}}}function m2(e,t,n,r,i,a,o){let s=t.has(`WEBGL_multisampled_render_to_texture`)?t.get(`WEBGL_multisampled_render_to_texture`):null,_=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),v=new H,y=new WeakMap,b=new Set,x,S=new WeakMap,C=new Set,w=new FinalizationRegistry(e=>C.delete(e)),T=!1;try{T=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function E(e,t){return T?new OffscreenCanvas(e,t):nn(`canvas`)}function D(e,t,n){let r=1,i=rt(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);x===void 0&&(x=E(n,a));let o=t?E(n,a):x;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),z(`WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}return`data`in e&&z(`WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e}return e}function O(e){return e.type===1015&&(t.has(`OES_texture_float_linear`)===!1||t.has(`EXT_color_buffer_float`)===!1)?!1:e.generateMipmaps}function k(t){e.generateMipmap(t)}function A(t){return t.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:t.isWebGL3DRenderTarget?e.TEXTURE_3D:t.isWebGLArrayRenderTarget||t.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function j(n,r,i,a,o,s=!1){if(n!==null){if(e[n]!==void 0)return e[n];z(`WebGLRenderer: Attempt to use non-existing WebGL internal format '`+n+`'`)}let c;a&&((c=t.get(`EXT_texture_norm16`))||z(`WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension`));let l=r;if(r===e.RED&&(i===e.FLOAT&&(l=e.R32F),i===e.HALF_FLOAT&&(l=e.R16F),i===e.UNSIGNED_BYTE&&(l=e.R8),i===e.UNSIGNED_SHORT&&c&&(l=c.R16_EXT),i===e.SHORT&&c&&(l=c.R16_SNORM_EXT)),r===e.RED_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.R8UI),i===e.UNSIGNED_SHORT&&(l=e.R16UI),i===e.UNSIGNED_INT&&(l=e.R32UI),i===e.BYTE&&(l=e.R8I),i===e.SHORT&&(l=e.R16I),i===e.INT&&(l=e.R32I)),r===e.RG&&(i===e.FLOAT&&(l=e.RG32F),i===e.HALF_FLOAT&&(l=e.RG16F),i===e.UNSIGNED_BYTE&&(l=e.RG8),i===e.UNSIGNED_SHORT&&c&&(l=c.RG16_EXT),i===e.SHORT&&c&&(l=c.RG16_SNORM_EXT)),r===e.RG_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RG8UI),i===e.UNSIGNED_SHORT&&(l=e.RG16UI),i===e.UNSIGNED_INT&&(l=e.RG32UI),i===e.BYTE&&(l=e.RG8I),i===e.SHORT&&(l=e.RG16I),i===e.INT&&(l=e.RG32I)),r===e.RGB_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGB8UI),i===e.UNSIGNED_SHORT&&(l=e.RGB16UI),i===e.UNSIGNED_INT&&(l=e.RGB32UI),i===e.BYTE&&(l=e.RGB8I),i===e.SHORT&&(l=e.RGB16I),i===e.INT&&(l=e.RGB32I)),r===e.RGBA_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGBA8UI),i===e.UNSIGNED_SHORT&&(l=e.RGBA16UI),i===e.UNSIGNED_INT&&(l=e.RGBA32UI),i===e.BYTE&&(l=e.RGBA8I),i===e.SHORT&&(l=e.RGBA16I),i===e.INT&&(l=e.RGBA32I)),r===e.RGB&&(i===e.UNSIGNED_SHORT&&c&&(l=c.RGB16_EXT),i===e.SHORT&&c&&(l=c.RGB16_SNORM_EXT),i===e.UNSIGNED_INT_5_9_9_9_REV&&(l=e.RGB9_E5),i===e.UNSIGNED_INT_10F_11F_11F_REV&&(l=e.R11F_G11F_B10F)),r===e.RGBA){let t=s?xt:rr.getTransfer(o);i===e.FLOAT&&(l=e.RGBA32F),i===e.HALF_FLOAT&&(l=e.RGBA16F),i===e.UNSIGNED_BYTE&&(l=t===`srgb`?e.SRGB8_ALPHA8:e.RGBA8),i===e.UNSIGNED_SHORT&&c&&(l=c.RGBA16_EXT),i===e.SHORT&&c&&(l=c.RGBA16_SNORM_EXT),i===e.UNSIGNED_SHORT_4_4_4_4&&(l=e.RGBA4),i===e.UNSIGNED_SHORT_5_5_5_1&&(l=e.RGB5_A1)}return(l===e.R16F||l===e.R32F||l===e.RG16F||l===e.RG32F||l===e.RGBA16F||l===e.RGBA32F)&&t.get(`EXT_color_buffer_float`),l}function M(t,n){let r;return t?n===null||n===1014||n===1020?r=e.DEPTH24_STENCIL8:n===1015?r=e.DEPTH32F_STENCIL8:n===1012&&(r=e.DEPTH24_STENCIL8,z(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):n===null||n===1014||n===1020?r=e.DEPTH_COMPONENT24:n===1015?r=e.DEPTH_COMPONENT32F:n===1012&&(r=e.DEPTH_COMPONENT16),r}function N(e,t){return O(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function P(e){let t=new WeakRef(e);r.get(e).__ref=t,C.add(t),w.register(e,t,t)}function te(e){let t=r.get(e).__ref;t!==void 0&&(C.delete(t),w.unregister(t))}function ne(e){ie(e.target)}function re(e){ae(e.target)}function ie(e){e.removeEventListener(`dispose`,ne),te(e),oe(e),e.isVideoTexture&&y.delete(e),e.isHTMLTexture&&b.delete(e)}function ae(e){e.removeEventListener(`dispose`,re),te(e),ce(e)}function oe(e){let t=r.get(e);if(t.__webglInit===void 0)return;let n=e.source,i=S.get(n);if(i){let r=i[t.__cacheKey];r.usedTimes--,r.usedTimes===0&&se(e),Object.keys(i).length===0&&S.delete(n)}r.remove(e)}function se(t){let n=r.get(t);e.deleteTexture(n.__webglTexture);let i=t.source,a=S.get(i);delete a[n.__cacheKey],o.memory.textures--}function ce(t){let n=r.get(t);n.__depthDisposeCallback&&n.__depthDisposeCallback();let i=t.depthTexture;if(i&&i.renderTarget===t&&ie(i),t.isWebGLCubeRenderTarget)for(let t=0;t<6;t++){if(Array.isArray(n.__webglFramebuffer[t]))for(let r=0;r<n.__webglFramebuffer[t].length;r++)e.deleteFramebuffer(n.__webglFramebuffer[t][r]);else e.deleteFramebuffer(n.__webglFramebuffer[t]);n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer[t])}else{if(Array.isArray(n.__webglFramebuffer))for(let t=0;t<n.__webglFramebuffer.length;t++)e.deleteFramebuffer(n.__webglFramebuffer[t]);else e.deleteFramebuffer(n.__webglFramebuffer);if(n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer),n.__webglMultisampledFramebuffer&&e.deleteFramebuffer(n.__webglMultisampledFramebuffer),n.__webglColorRenderbuffer)for(let t=0;t<n.__webglColorRenderbuffer.length;t++)n.__webglColorRenderbuffer[t]&&e.deleteRenderbuffer(n.__webglColorRenderbuffer[t]);n.__webglDepthRenderbuffer&&e.deleteRenderbuffer(n.__webglDepthRenderbuffer)}let a=t.textures;for(let t=0,n=a.length;t<n;t++){let n=r.get(a[t]);n.__webglTexture&&(e.deleteTexture(n.__webglTexture),o.memory.textures--),r.remove(a[t])}r.remove(t)}let le=0;function ue(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.mipmapsAutoUpdate),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}function de(t,i){let a=r.get(t);if(t.isVideoTexture&&function(e){let t=o.render.frame;y.get(e)!==t&&(y.set(e,t),e.update())}(t),t.isRenderTargetTexture===!1&&t.isExternalTexture!==!0&&t.version>0&&a.__version!==t.version){let e=t.image;if(e===null)z(`WebGLRenderer: Texture marked for update but no image data found.`);else if(e.complete===!1)z(`WebGLRenderer: Texture marked for update but image is incomplete`);else{be(a,t,i);return}}else t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null);n.bindTexture(e.TEXTURE_2D,a.__webglTexture,e.TEXTURE0+i)}function fe(t,i){let a=r.get(t);t.version>0&&a.__version!==t.version?xe(a,t,i):n.bindTexture(e.TEXTURE_CUBE_MAP,a.__webglTexture,e.TEXTURE0+i)}let pe={[c]:e.REPEAT,[l]:e.CLAMP_TO_EDGE,[u]:e.MIRRORED_REPEAT},me={[d]:e.NEAREST,[f]:e.NEAREST_MIPMAP_NEAREST,[p]:e.NEAREST_MIPMAP_LINEAR,[m]:e.LINEAR,[h]:e.LINEAR_MIPMAP_NEAREST,[g]:e.LINEAR_MIPMAP_LINEAR},he={512:e.NEVER,519:e.ALWAYS,513:e.LESS,515:e.LEQUAL,514:e.EQUAL,518:e.GEQUAL,516:e.GREATER,517:e.NOTEQUAL};function ge(n,a){let o=a.magFilter,s=a.minFilter;if(a.type===1015&&a.format!==1026&&a.format!==1027&&t.has(`OES_texture_float_linear`)===!1&&((o!==1003||s!==1003&&s!==1004)&&cn(`WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device. Falling back to nearest filtering.`),o=d,s=s!==1003&&s!==1006&&a.mipmaps.length>0?f:d),e.texParameteri(n,e.TEXTURE_WRAP_S,pe[a.wrapS]),e.texParameteri(n,e.TEXTURE_WRAP_T,pe[a.wrapT]),(n===e.TEXTURE_3D||n===e.TEXTURE_2D_ARRAY)&&e.texParameteri(n,e.TEXTURE_WRAP_R,pe[a.wrapR]),e.texParameteri(n,e.TEXTURE_MAG_FILTER,me[o]),e.texParameteri(n,e.TEXTURE_MIN_FILTER,me[s]),a.compareFunction&&(e.texParameteri(n,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(n,e.TEXTURE_COMPARE_FUNC,he[a.compareFunction])),t.has(`EXT_texture_filter_anisotropic`)===!0){if(a.magFilter===1003||a.minFilter!==1005&&a.minFilter!==1008||a.type===1015&&t.has(`OES_texture_float_linear`)===!1)return;if(a.anisotropy>1||r.get(a).__currentAnisotropy){let o=t.get(`EXT_texture_filter_anisotropic`);e.texParameterf(n,o.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(a.anisotropy,i.getMaxAnisotropy())),r.get(a).__currentAnisotropy=a.anisotropy}}}function _e(t,n){let r=!1;t.__webglInit===void 0&&(t.__webglInit=!0,n.addEventListener(`dispose`,ne),P(n));let i=n.source,a=S.get(i);a===void 0&&(a={},S.set(i,a));let s=ue(n);if(s!==t.__cacheKey){a[s]===void 0&&(a[s]={texture:e.createTexture(),usedTimes:0},o.memory.textures++,r=!0),a[s].usedTimes++;let i=a[t.__cacheKey];i!==void 0&&(a[t.__cacheKey].usedTimes--,i.usedTimes===0&&se(n)),t.__cacheKey=s,t.__webglTexture=a[s].texture}return r}function ve(e,t,n){return Math.floor(Math.floor(e/n)/t)}function ye(t,r,i,a){let o=t.updateRanges;if(o.length===0)n.texSubImage2D(e.TEXTURE_2D,0,0,0,r.width,r.height,i,a,r.data);else{o.sort((e,t)=>e.start-t.start);let s=0;for(let e=1;e<o.length;e++){let t=o[s],n=o[e],i=t.start+t.count,a=ve(n.start,r.width,4),c=ve(t.start,r.width,4);n.start<=i+1&&a===c&&ve(n.start+n.count-1,r.width,4)===a?t.count=Math.max(t.count,n.start+n.count-t.start):(++s,o[s]=n)}o.length=s+1;let c=n.getParameter(e.UNPACK_ROW_LENGTH),l=n.getParameter(e.UNPACK_SKIP_PIXELS),u=n.getParameter(e.UNPACK_SKIP_ROWS);n.pixelStorei(e.UNPACK_ROW_LENGTH,r.width);for(let t=0,s=o.length;t<s;t++){let s=o[t],c=Math.floor(s.start/4),l=Math.ceil(s.count/4),u=c%r.width,d=Math.floor(c/r.width),f=l;n.pixelStorei(e.UNPACK_SKIP_PIXELS,u),n.pixelStorei(e.UNPACK_SKIP_ROWS,d),n.texSubImage2D(e.TEXTURE_2D,0,u,d,f,1,i,a,r.data)}t.clearUpdateRanges(),n.pixelStorei(e.UNPACK_ROW_LENGTH,c),n.pixelStorei(e.UNPACK_SKIP_PIXELS,l),n.pixelStorei(e.UNPACK_SKIP_ROWS,u)}}function be(t,o,s){let c=e.TEXTURE_2D;(o.isDataArrayTexture||o.isCompressedArrayTexture)&&(c=e.TEXTURE_2D_ARRAY),o.isData3DTexture&&(c=e.TEXTURE_3D);let l=_e(t,o),u=o.source;n.bindTexture(c,t.__webglTexture,e.TEXTURE0+s);let d=r.get(u);if(u.version!==d.__version||l===!0){if(n.activeTexture(e.TEXTURE0+s),!(typeof ImageBitmap<`u`&&o.image instanceof ImageBitmap)){let t=rr.getPrimaries(rr.workingColorSpace),r=o.colorSpace===``?null:rr.getPrimaries(o.colorSpace),i=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,i)}n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment);let r=D(o.image,!1,i.maxTextureSize);r=nt(o,r);let f=a.convert(o.format,o.colorSpace),p=a.convert(o.type),m=j(o.internalFormat,f,p,o.normalized,o.colorSpace,o.isVideoTexture);ge(c,o);let h,g=o.mipmaps,_=o.isVideoTexture!==!0,v=d.__version===void 0||l===!0,y=u.dataReady,x=N(o,r);if(o.isDepthTexture)m=M(o.format===ee,o.type),v&&(_?n.texStorage2D(e.TEXTURE_2D,1,m,r.width,r.height):n.texImage2D(e.TEXTURE_2D,0,m,r.width,r.height,0,f,p,null));else if(o.isDataTexture){if(g.length>0){_&&v&&n.texStorage2D(e.TEXTURE_2D,x,m,g[0].width,g[0].height);for(let t=0,r=g.length;t<r;t++)h=g[t],_?y&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,f,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,f,p,h.data);o.generateMipmaps=!1}else _?(v&&n.texStorage2D(e.TEXTURE_2D,x,m,r.width,r.height),y&&ye(o,r,f,p)):n.texImage2D(e.TEXTURE_2D,0,m,r.width,r.height,0,f,p,r.data)}else if(o.isCompressedTexture){if(o.isCompressedArrayTexture){_&&v&&n.texStorage3D(e.TEXTURE_2D_ARRAY,x,m,g[0].width,g[0].height,r.depth);for(let t=0,i=g.length;t<i;t++)if(h=g[t],o.format!==1023){if(f!==null){if(_){if(y){if(o.layerUpdates.size>0){let r=vg(h.width,h.height,o.format,o.type);for(let i of o.layerUpdates){let a=h.data.subarray(i*r/h.data.BYTES_PER_ELEMENT,(i+1)*r/h.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,t,0,0,i,h.width,h.height,1,f,a)}}else n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,t,0,0,0,h.width,h.height,r.depth,f,h.data)}}else n.compressedTexImage3D(e.TEXTURE_2D_ARRAY,t,m,h.width,h.height,r.depth,0,h.data,0,0)}else z(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`)}else _?y&&n.texSubImage3D(e.TEXTURE_2D_ARRAY,t,0,0,0,h.width,h.height,r.depth,f,p,h.data):n.texImage3D(e.TEXTURE_2D_ARRAY,t,m,h.width,h.height,r.depth,0,f,p,h.data);o.layerUpdates.size>0&&o.clearLayerUpdates()}else{_&&v&&n.texStorage2D(e.TEXTURE_2D,x,m,g[0].width,g[0].height);for(let t=0,r=g.length;t<r;t++)h=g[t],o.format===1023?_?y&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,f,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,f,p,h.data):f===null?z(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):_?y&&n.compressedTexSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,f,h.data):n.compressedTexImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,h.data)}}else if(o.isDataArrayTexture){if(_){if(v&&n.texStorage3D(e.TEXTURE_2D_ARRAY,x,m,r.width,r.height,r.depth),y){if(o.layerUpdates.size>0){let t=vg(r.width,r.height,o.format,o.type);for(let i of o.layerUpdates){let a=r.data.subarray(i*t/r.data.BYTES_PER_ELEMENT,(i+1)*t/r.data.BYTES_PER_ELEMENT);n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,i,r.width,r.height,1,f,p,a)}o.clearLayerUpdates()}else n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,r.width,r.height,r.depth,f,p,r.data)}}else n.texImage3D(e.TEXTURE_2D_ARRAY,0,m,r.width,r.height,r.depth,0,f,p,r.data)}else if(o.isData3DTexture)_?(v&&n.texStorage3D(e.TEXTURE_3D,x,m,r.width,r.height,r.depth),y&&n.texSubImage3D(e.TEXTURE_3D,0,0,0,0,r.width,r.height,r.depth,f,p,r.data)):n.texImage3D(e.TEXTURE_3D,0,m,r.width,r.height,r.depth,0,f,p,r.data);else if(o.isFramebufferTexture){if(v){if(_)n.texStorage2D(e.TEXTURE_2D,x,m,r.width,r.height);else{let t=r.width,i=r.height;for(let r=0;r<x;r++)n.texImage2D(e.TEXTURE_2D,r,m,t,i,0,f,p,null),t>>=1,i>>=1}}}else if(o.isHTMLTexture){if(typeof e.texElementSubImage2D==`function`){let i=e.canvas,a;if(i.getAttribute(`content`)!==`drawable`&&i.setAttribute(`content`,`drawable`),r.hasAttribute(`drawable`)||r.setAttribute(`drawable`,``),r.parentNode!==i){i.appendChild(r),b.add(o),i.onpaint=e=>{let t=e.changedElements;for(let e of b)t.includes(e.image)&&(e.needsUpdate=!0)},i.requestPaint();return}try{a=i.getElementImageDefaultSize(r)}catch(e){if(e.name!==`InvalidStateError`)throw e;i.requestPaint();return}let s=Math.ceil(a.width),c=Math.ceil(a.height);if(s===0||c===0)return;(v||t.__width!==s||t.__height!==c)&&(n.texImage2D(e.TEXTURE_2D,0,e.RGBA8,s,c,0,e.RGBA,e.UNSIGNED_BYTE,null),t.__width=s,t.__height=c),e.texElementSubImage2D(e.TEXTURE_2D,0,0,0,r,{width:s,height:c}),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)}}else if(g.length>0){if(_&&v){let t=rt(g[0]);n.texStorage2D(e.TEXTURE_2D,x,m,t.width,t.height)}for(let t=0,r=g.length;t<r;t++)h=g[t],_?y&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,f,p,h):n.texImage2D(e.TEXTURE_2D,t,m,f,p,h);o.generateMipmaps=!1}else if(_){if(v){let t=rt(r);n.texStorage2D(e.TEXTURE_2D,x,m,t.width,t.height)}y&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,f,p,r)}else n.texImage2D(e.TEXTURE_2D,0,m,f,p,r);O(o)&&o.mipmapsAutoUpdate===!0&&k(c),d.__version=u.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function xe(t,o,s){if(o.image.length!==6)return;let c=_e(t,o),l=o.source;n.bindTexture(e.TEXTURE_CUBE_MAP,t.__webglTexture,e.TEXTURE0+s);let u=r.get(l);if(l.version!==u.__version||c===!0){n.activeTexture(e.TEXTURE0+s);let t=rr.getPrimaries(rr.workingColorSpace),r=o.colorSpace===``?null:rr.getPrimaries(o.colorSpace),d=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,d);let f=o.isCompressedTexture||o.image[0].isCompressedTexture,p=o.image[0]&&o.image[0].isDataTexture,m=[];for(let e=0;e<6;e++)!f&&!p?m[e]=D(o.image[e],!0,i.maxCubemapSize):m[e]=p?o.image[e].image:o.image[e],m[e]=nt(o,m[e]);let h=m[0],g=a.convert(o.format,o.colorSpace),_=a.convert(o.type),v=j(o.internalFormat,g,_,o.normalized,o.colorSpace),y=o.isVideoTexture!==!0,b=u.__version===void 0||c===!0,x=l.dataReady,S=N(o,h),C;if(ge(e.TEXTURE_CUBE_MAP,o),o.isDepthTexture){if(v=M(o.format===ee,o.type),b){if(y)n.texStorage2D(e.TEXTURE_CUBE_MAP,1,v,h.width,h.height);else for(let t=0;t<6;t++)n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,h.width,h.height,0,g,_,null)}}else if(f){y&&b&&n.texStorage2D(e.TEXTURE_CUBE_MAP,S,v,h.width,h.height);for(let t=0;t<6;t++){C=m[t].mipmaps;for(let r=0;r<C.length;r++){let i=C[r];o.format===1023?y?x&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,v,i.width,i.height,0,g,_,i.data):g===null?z(`WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):y?x&&n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,i.data):n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,v,i.width,i.height,0,i.data)}}}else{if(C=o.mipmaps,y&&b){C.length>0&&S++;let t=rt(m[0]);n.texStorage2D(e.TEXTURE_CUBE_MAP,S,v,t.width,t.height)}for(let t=0;t<6;t++)if(p){y?x&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,m[t].width,m[t].height,g,_,m[t].data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,m[t].width,m[t].height,0,g,_,m[t].data);for(let r=0;r<C.length;r++){let i=C[r].image[t].image;y?x&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,v,i.width,i.height,0,g,_,i.data)}}else{y?x&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,g,_,m[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,g,_,m[t]);for(let r=0;r<C.length;r++){let i=C[r];y?x&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,g,_,i.image[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,v,g,_,i.image[t])}}}O(o)&&o.mipmapsAutoUpdate===!0&&k(e.TEXTURE_CUBE_MAP),u.__version=l.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function Se(t,i,o,c,l,u){let d=a.convert(o.format,o.colorSpace),f=a.convert(o.type),p=j(o.internalFormat,d,f,o.normalized,o.colorSpace),m=r.get(i),h=r.get(o);if(h.__renderTarget=i,!m.__hasExternalTextures){let t=Math.max(1,i.width>>u),r=Math.max(1,i.height>>u);l===e.TEXTURE_3D||l===e.TEXTURE_2D_ARRAY?n.texImage3D(l,u,p,t,r,i.depth,0,d,f,null):n.texImage2D(l,u,p,t,r,0,d,f,null)}n.bindFramebuffer(e.FRAMEBUFFER,t),tt(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,c,l,h.__webglTexture,0,et(i)):(l===e.TEXTURE_2D||l>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&l<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,c,l,h.__webglTexture,u),n.bindFramebuffer(e.FRAMEBUFFER,null)}function Ce(t,n,r){if(e.bindRenderbuffer(e.RENDERBUFFER,t),n.depthBuffer){let i=n.depthTexture,a=i&&i.isDepthTexture?i.type:null,o=M(n.stencilBuffer,a),c=n.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;tt(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,et(n),o,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,et(n),o,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,o,n.width,n.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,c,e.RENDERBUFFER,t)}else{let t=n.textures;for(let i=0;i<t.length;i++){let o=t[i],c=a.convert(o.format,o.colorSpace),l=a.convert(o.type),u=j(o.internalFormat,c,l,o.normalized,o.colorSpace);tt(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,et(n),u,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,et(n),u,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,u,n.width,n.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function we(t,i,a){let o=i.isWebGLCubeRenderTarget===!0;if(n.bindFramebuffer(e.FRAMEBUFFER,t),!(i.depthTexture&&i.depthTexture.isDepthTexture))throw Error(`THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.`);let c=r.get(i.depthTexture);c.__renderTarget=i;let l=o?i.depthTexture.image[0]:i.depthTexture.image;c.__webglTexture&&l.width===i.width&&l.height===i.height||(l.width=i.width,l.height=i.height,i.depthTexture.needsUpdate=!0),o?fe(i.depthTexture,0):de(i.depthTexture,0);let u=c.__webglTexture,d=et(i),f=o?e.TEXTURE_CUBE_MAP_POSITIVE_X+a:e.TEXTURE_2D,p=i.depthTexture.format===1027?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;if(i.depthTexture.format===1026)tt(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else if(i.depthTexture.format===1027)tt(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else throw Error(`THREE.WebGLTextures: Unknown depthTexture format.`)}function Te(t){let i=r.get(t),a=t.isWebGLCubeRenderTarget===!0;if(i.__boundDepthTexture!==t.depthTexture){let e=t.depthTexture;if(i.__depthDisposeCallback&&i.__depthDisposeCallback(),e){let t=()=>{delete i.__boundDepthTexture,delete i.__depthDisposeCallback,e.removeEventListener(`dispose`,t)};e.addEventListener(`dispose`,t),i.__depthDisposeCallback=t}i.__boundDepthTexture=e}if(t.depthTexture&&!i.__autoAllocateDepthBuffer){if(a)for(let e=0;e<6;e++)we(i.__webglFramebuffer[e],t,e);else t.texture.mipmaps.length>0?we(i.__webglFramebuffer[0],t,0):we(i.__webglFramebuffer,t,0)}else if(a){i.__webglDepthbuffer=[];for(let r=0;r<6;r++)if(n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[r]),i.__webglDepthbuffer[r]===void 0)i.__webglDepthbuffer[r]=e.createRenderbuffer(),Ce(i.__webglDepthbuffer[r],t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,a=i.__webglDepthbuffer[r];e.bindRenderbuffer(e.RENDERBUFFER,a),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,a)}}else if(t.texture.mipmaps.length>0?n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[0]):n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer),i.__webglDepthbuffer===void 0)i.__webglDepthbuffer=e.createRenderbuffer(),Ce(i.__webglDepthbuffer,t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,r=i.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,r),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,r)}n.bindFramebuffer(e.FRAMEBUFFER,null)}let Ee=[];function et(e){return Math.min(i.maxSamples,e.samples)}function tt(e){let n=r.get(e);return e.samples>0&&t.has(`WEBGL_multisampled_render_to_texture`)===!0&&n.__useRenderToTexture!==!1}function nt(e,t){let n=e.colorSpace,r=e.format,i=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||n!==`srgb-linear`&&n!==``&&(rr.getTransfer(n)===`srgb`?(r!==1023||i!==1009)&&z(`WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):B(`WebGLTextures: Unsupported texture color space:`,n)),t}function rt(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(v.width=e.naturalWidth||e.width,v.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(v.width=e.displayWidth,v.height=e.displayHeight):(v.width=e.width,v.height=e.height),v}this.allocateTextureUnit=function(){let e=le;return e>=i.maxTextures&&z(`WebGLTextures: Trying to use `+(e+1)+` texture units while this GPU supports only `+i.maxTextures),le+=1,e},this.resetTextureUnits=function(){le=0},this.getTextureUnits=function(){return le},this.setTextureUnits=function(e){le=e},this.setTexture2D=de,this.setTexture2DArray=function(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?be(a,t,i):(t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null),n.bindTexture(e.TEXTURE_2D_ARRAY,a.__webglTexture,e.TEXTURE0+i))},this.setTexture3D=function(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?be(a,t,i):n.bindTexture(e.TEXTURE_3D,a.__webglTexture,e.TEXTURE0+i)},this.setTextureCube=fe,this.rebindTextures=function(t,n,i){let a=r.get(t);n!==void 0&&Se(a.__webglFramebuffer,t,t.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),i!==void 0&&Te(t)},this.setupRenderTarget=function(t){let i=t.texture,s=r.get(t),c=r.get(i);t.addEventListener(`dispose`,re),P(t);let l=t.textures,u=t.isWebGLCubeRenderTarget===!0,d=l.length>1;if(d||(c.__webglTexture===void 0&&(c.__webglTexture=e.createTexture()),c.__version=i.version,o.memory.textures++),u){s.__webglFramebuffer=[];for(let t=0;t<6;t++)if(i.mipmaps.length>0){s.__webglFramebuffer[t]=[];for(let n=0;n<i.mipmaps.length;n++)s.__webglFramebuffer[t][n]=e.createFramebuffer()}else s.__webglFramebuffer[t]=e.createFramebuffer()}else{if(i.mipmaps.length>0){s.__webglFramebuffer=[];for(let t=0;t<i.mipmaps.length;t++)s.__webglFramebuffer[t]=e.createFramebuffer()}else s.__webglFramebuffer=e.createFramebuffer();if(d)for(let t=0,n=l.length;t<n;t++){let n=r.get(l[t]);n.__webglTexture===void 0&&(n.__webglTexture=e.createTexture(),o.memory.textures++)}if(t.samples>0&&tt(t)===!1){s.__webglMultisampledFramebuffer=e.createFramebuffer(),s.__webglColorRenderbuffer=[],n.bindFramebuffer(e.FRAMEBUFFER,s.__webglMultisampledFramebuffer);for(let n=0;n<l.length;n++){let r=l[n];s.__webglColorRenderbuffer[n]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,s.__webglColorRenderbuffer[n]);let i=a.convert(r.format,r.colorSpace),o=a.convert(r.type),c=j(r.internalFormat,i,o,r.normalized,r.colorSpace,t.isXRRenderTarget===!0),u=et(t);e.renderbufferStorageMultisample(e.RENDERBUFFER,u,c,t.width,t.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+n,e.RENDERBUFFER,s.__webglColorRenderbuffer[n])}e.bindRenderbuffer(e.RENDERBUFFER,null),t.depthBuffer&&(s.__webglDepthRenderbuffer=e.createRenderbuffer(),Ce(s.__webglDepthRenderbuffer,t,!0)),n.bindFramebuffer(e.FRAMEBUFFER,null)}}if(u){n.bindTexture(e.TEXTURE_CUBE_MAP,c.__webglTexture),ge(e.TEXTURE_CUBE_MAP,i);for(let n=0;n<6;n++)if(i.mipmaps.length>0)for(let r=0;r<i.mipmaps.length;r++)Se(s.__webglFramebuffer[n][r],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,r);else Se(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,0);O(i)?k(e.TEXTURE_CUBE_MAP):i.mipmaps.length>0&&e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}else if(d){for(let i=0,a=l.length;i<a;i++){let a=l[i],o=r.get(a),c=e.TEXTURE_2D;(t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(c=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(c,o.__webglTexture),ge(c,a),Se(s.__webglFramebuffer,t,a,e.COLOR_ATTACHMENT0+i,c,0),O(a)&&k(c)}n.unbindTexture()}else{let r=e.TEXTURE_2D;if((t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(r=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(r,c.__webglTexture),ge(r,i),i.mipmaps.length>0)for(let n=0;n<i.mipmaps.length;n++)Se(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,r,n);else Se(s.__webglFramebuffer,t,i,e.COLOR_ATTACHMENT0,r,0);O(i)?k(r):i.mipmaps.length>0&&e.texParameteri(r,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}t.depthBuffer&&Te(t)},this.updateRenderTargetMipmap=function(e){let t=e.textures;for(let i=0,a=t.length;i<a;i++){let a=t[i];if(O(a)&&a.mipmapsAutoUpdate===!0){let t=A(e),i=r.get(a).__webglTexture;n.bindTexture(t,i),k(t),n.unbindTexture()}}},this.updateMultisampleRenderTarget=function(t){if(t.samples>0){if(tt(t)===!1){let i=t.textures,a=t.width,o=t.height,s=e.COLOR_BUFFER_BIT,c=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,l=r.get(t),u=i.length>1;if(u)for(let t=0;t<i.length;t++)n.bindFramebuffer(e.FRAMEBUFFER,l.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,null),n.bindFramebuffer(e.FRAMEBUFFER,l.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,null,0);n.bindFramebuffer(e.READ_FRAMEBUFFER,l.__webglMultisampledFramebuffer),t.texture.mipmaps.length>0?n.bindFramebuffer(e.DRAW_FRAMEBUFFER,l.__webglFramebuffer[0]):n.bindFramebuffer(e.DRAW_FRAMEBUFFER,l.__webglFramebuffer);for(let n=0;n<i.length;n++){if(t.resolveDepthBuffer&&(t.depthBuffer&&(s|=e.DEPTH_BUFFER_BIT),t.stencilBuffer&&t.resolveStencilBuffer&&(s|=e.STENCIL_BUFFER_BIT)),u){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,l.__webglColorRenderbuffer[n]);let t=r.get(i[n]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0)}e.blitFramebuffer(0,0,a,o,0,0,a,o,s,e.NEAREST),_===!0&&(Ee.length=0,Ee.push(e.COLOR_ATTACHMENT0+n),t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&Ee.push(c),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,Ee))}if(n.bindFramebuffer(e.READ_FRAMEBUFFER,null),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),u)for(let t=0;t<i.length;t++){n.bindFramebuffer(e.FRAMEBUFFER,l.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,l.__webglColorRenderbuffer[t]);let a=r.get(i[t]).__webglTexture;n.bindFramebuffer(e.FRAMEBUFFER,l.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,a,0)}n.bindFramebuffer(e.DRAW_FRAMEBUFFER,l.__webglMultisampledFramebuffer)}else if(t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&_){let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[n])}}},this.setupDepthRenderbuffer=Te,this.setupFrameBufferTexture=Se,this.useMultisampledRTT=tt,this.dispose=function(){for(let e of C){let t=e.deref();t!==void 0&&(t.isRenderTarget===!0?ae(t):ie(t))}C.clear(),b.clear()}}function h2(e,t){return{convert:function(n,r=``){let i,a=rr.getTransfer(r);if(n===1009)return e.UNSIGNED_BYTE;if(n===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(n===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(n===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(n===35899)return e.UNSIGNED_INT_10F_11F_11F_REV;if(n===1010)return e.BYTE;if(n===1011)return e.SHORT;if(n===1012)return e.UNSIGNED_SHORT;if(n===1013)return e.INT;if(n===1014)return e.UNSIGNED_INT;if(n===1015)return e.FLOAT;if(n===1016)return e.HALF_FLOAT;if(n===1021)return e.ALPHA;if(n===1022)return e.RGB;if(n===1023)return e.RGBA;if(n===1026)return e.DEPTH_COMPONENT;if(n===1027)return e.DEPTH_STENCIL;if(n===1028)return e.RED;if(n===1029)return e.RED_INTEGER;if(n===1030)return e.RG;if(n===1031)return e.RG_INTEGER;if(n===1033)return e.RGBA_INTEGER;if(n===33776||n===33777||n===33778||n===33779){if(a===`srgb`){if((i=t.get(`WEBGL_compressed_texture_s3tc_srgb`))!==null){if(n===33776)return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null}else if((i=t.get(`WEBGL_compressed_texture_s3tc`))!==null){if(n===33776)return i.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null}if(n===35840||n===35841||n===35842||n===35843){if((i=t.get(`WEBGL_compressed_texture_pvrtc`))!==null){if(n===35840)return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===35841)return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===35842)return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===35843)return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null}if(n===36196||n===37492||n===37496||n===37488||n===37489||n===37490||n===37491){if((i=t.get(`WEBGL_compressed_texture_etc`))!==null){if(n===36196||n===37492)return a===`srgb`?i.COMPRESSED_SRGB8_ETC2:i.COMPRESSED_RGB8_ETC2;if(n===37496)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:i.COMPRESSED_RGBA8_ETC2_EAC;if(n===37488)return i.COMPRESSED_R11_EAC;if(n===37489)return i.COMPRESSED_SIGNED_R11_EAC;if(n===37490)return i.COMPRESSED_RG11_EAC;if(n===37491)return i.COMPRESSED_SIGNED_RG11_EAC}else return null}if(n===37808||n===37809||n===37810||n===37811||n===37812||n===37813||n===37814||n===37815||n===37816||n===37817||n===37818||n===37819||n===37820||n===37821){if((i=t.get(`WEBGL_compressed_texture_astc`))!==null){if(n===37808)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:i.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===37809)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:i.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===37810)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:i.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===37811)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:i.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===37812)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:i.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===37813)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:i.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===37814)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:i.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===37815)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:i.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===37816)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:i.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===37817)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:i.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===37818)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:i.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===37819)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:i.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===37820)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:i.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===37821)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:i.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null}if(n===36492||n===36494||n===36495){if((i=t.get(`EXT_texture_compression_bptc`))!==null){if(n===36492)return a===`srgb`?i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:i.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===36494)return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===36495)return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null}if(n===36283||n===36284||n===36285||n===36286){if((i=t.get(`EXT_texture_compression_rgtc`))!==null){if(n===36283)return i.COMPRESSED_RED_RGTC1_EXT;if(n===36284)return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===36285)return i.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===36286)return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null}return n===1020?e.UNSIGNED_INT_24_8:e[n]===void 0?null:e[n]}}}var g2=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,_2=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,v2=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new du(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new fp({vertexShader:g2,fragmentShader:_2,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new sc(new wf(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},y2=class extends dn{constructor(e,t){super();let n=this,r=null,i=1,a=null,o=`local-floor`,s=1,c=null,l=null,u=null,d=null,f=null,p=null,m=typeof XRWebGLBinding<`u`,h=new v2,g={},v=t.getContextAttributes(),y=null,b=null,x=[],C=[],w=new H,T=null,E=null,O=new ph;O.viewport=new G;let k=new ph;k.viewport=new G;let A=[O,k],j=new tg,P=null,te=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=x[e];return t===void 0&&(t=new Si,x[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=x[e];return t===void 0&&(t=new Si,x[e]=t),t.getGripSpace()},this.getHand=function(e){let t=x[e];return t===void 0&&(t=new Si,x[e]=t),t.getHandSpace()};function ne(e){let t=C.indexOf(e.inputSource);if(t===-1)return;let n=x[t];n!==void 0&&(n.update(e.inputSource,e.frame,c||a),n.dispatchEvent({type:e.type,data:e.inputSource}))}function re(){r.removeEventListener(`select`,ne),r.removeEventListener(`selectstart`,ne),r.removeEventListener(`selectend`,ne),r.removeEventListener(`squeeze`,ne),r.removeEventListener(`squeezestart`,ne),r.removeEventListener(`squeezeend`,ne),r.removeEventListener(`end`,re),r.removeEventListener(`inputsourceschange`,ie);for(let e=0;e<x.length;e++){let t=C[e];t!==null&&(C[e]=null,x[e].disconnect(t))}P=null,te=null,h.reset();for(let e in g)delete g[e];if(e.setRenderTarget(y),f=null,d=null,u=null,r=null,b=null,ce.stop(),n.isPresenting=!1,e.setPixelRatio(T),e.setSize(w.width,w.height,!1),E!==null){let e=E.camera;e.fov=E.fov,e.zoom=E.zoom,e.updateProjectionMatrix(),E=null}n.dispatchEvent({type:`sessionend`})}this.setFramebufferScaleFactor=function(e){i=e,n.isPresenting===!0&&z(`WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){o=e,n.isPresenting===!0&&z(`WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(e){c=e},this.getBaseLayer=function(){return d===null?f:d},this.getBinding=function(){return u===null&&m&&(u=new XRWebGLBinding(r,t)),u},this.getFrame=function(){return p},this.getSession=function(){return r},this.setSession=async function(l){if((r=l)!==null){if(y=e.getRenderTarget(),r.addEventListener(`select`,ne),r.addEventListener(`selectstart`,ne),r.addEventListener(`selectend`,ne),r.addEventListener(`squeeze`,ne),r.addEventListener(`squeezestart`,ne),r.addEventListener(`squeezeend`,ne),r.addEventListener(`end`,re),r.addEventListener(`inputsourceschange`,ie),v.xrCompatible!==!0&&await t.makeXRCompatible(),T=e.getPixelRatio(),e.getSize(w),m&&`createProjectionLayer`in XRWebGLBinding.prototype){let n=null,a=null,o=null;v.depth&&(o=v.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=v.stencil?ee:N,a=v.stencil?D:S);let s={colorFormat:t.RGBA8,depthFormat:o,scaleFactor:i};u=this.getBinding(),d=u.createProjectionLayer(s),r.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),b=new hr(d.textureWidth,d.textureHeight,{format:M,type:_,depthTexture:new lu(d.textureWidth,d.textureHeight,a,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:v.stencil,colorSpace:e.outputColorSpace,samples:v.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{let n={antialias:v.antialias,alpha:!0,depth:v.depth,stencil:v.stencil,framebufferScaleFactor:i};f=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:f}),e.setPixelRatio(1),e.setSize(f.framebufferWidth,f.framebufferHeight,!1),b=new hr(f.framebufferWidth,f.framebufferHeight,{format:M,type:_,colorSpace:e.outputColorSpace,stencilBuffer:v.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}b.isXRRenderTarget=!0,this.setFoveation(s),c=null,a=await r.requestReferenceSpace(o),ce.setContext(r),ce.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return h.getDepthTexture()};function ie(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=C.indexOf(n);r>=0&&(C[r]=null,x[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=C.indexOf(n);if(r===-1){for(let e=0;e<x.length;e++)if(e>=C.length){C.push(n),r=e;break}else if(C[e]===null){C[e]=n,r=e;break}if(r===-1)break}let i=x[r];i&&i.connect(n)}}function ae(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;h.texture!==null&&(h.depthNear>0&&(t=h.depthNear),h.depthFar>0&&(n=h.depthFar)),j.near=k.near=O.near=t,j.far=k.far=O.far=n,(P!==j.near||te!==j.far)&&(r.updateRenderState({depthNear:j.near,depthFar:j.far}),P=j.near,te=j.far),j.layers.mask=e.layers.mask|6,O.layers.mask=j.layers.mask&-5,k.layers.mask=j.layers.mask&-3;let i=e.parent,a=j.cameras;ae(j,i);for(let e=0;e<a.length;e++)ae(a[e],i);j.projectionMatrix.copy(O.projectionMatrix),j.projectionMatrixInverse.copy(O.projectionMatrixInverse),E===null&&e.isPerspectiveCamera&&(E={camera:e,fov:e.fov,zoom:e.zoom}),oe(e,j,i)};function oe(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=hn*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}this.getCamera=function(){return j},this.getFoveation=function(){if(d!==null||f!==null)return s},this.setFoveation=function(e){s=e,d!==null&&(d.fixedFoveation=e),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=e)},this.hasDepthSensing=function(){return h.texture!==null},this.getDepthSensingMesh=function(){return h.getMesh(j)},this.getCameraTexture=function(e){return g[e]};let se=null,ce=new bg;ce.setAnimationLoop(function(t,i){if(l=i.getViewerPose(c||a),p=i,l!==null){let t=l.views;f!==null&&(e.setRenderTargetFramebuffer(b,f.framebuffer),e.setRenderTarget(b));let i=!1;t.length!==j.cameras.length&&(j.cameras.length=0,i=!0);for(let n=0;n<t.length;n++){let r=t[n],a=null;if(f!==null)a=f.getViewport(r);else{let t=u.getViewSubImage(d,r);a=t.viewport,n===0&&(e.setRenderTargetTextures(b,t.colorTexture,t.depthStencilTexture),e.setRenderTarget(b))}let o=A[n];o===void 0&&(o=new ph,o.layers.enable(n),o.viewport=new G,A[n]=o),o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.projectionMatrix.fromArray(r.projectionMatrix),o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.viewport.set(a.x,a.y,a.width,a.height),n===0&&(j.matrix.copy(o.matrix),j.matrix.decompose(j.position,j.quaternion,j.scale)),i===!0&&j.cameras.push(o)}let a=r.enabledFeatures;if(a&&a.includes(`depth-sensing`)&&r.depthUsage==`gpu-optimized`&&m){u=n.getBinding();let e=u.getDepthInformation(t[0]);e&&e.isValid&&e.texture&&h.init(e,r.renderState)}if(a&&a.includes(`camera-access`)&&m){e.state.unbindTexture(),u=n.getBinding();for(let e=0;e<t.length;e++){let n=t[e].camera;if(n){let e=g[n];e||(e=new du,g[n]=e);let t=u.getCameraImage(n);e.sourceTexture=t}}}}for(let e=0;e<x.length;e++){let t=C[e],n=x[e];t!==null&&n!==void 0&&n.update(t,i,c||a)}se&&se(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),p=null}),this.setAnimationLoop=function(e){se=e},this.dispose=function(){}}},b2=new K,x2=new W;x2.set(-1,0,0,0,1,0,0,0,1);function S2(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,e.envMapRotation.value.setFromMatrix4(b2.makeRotationFromEuler(o)).transpose(),a.isCubeTexture&&a.isRenderTargetTexture===!1&&e.envMapRotation.value.premultiply(x2),e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}function i(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function a(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function o(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}function s(e,t,r){e.ior.value=t.ior,t.diffuseRoughness>0&&(e.diffuseRoughness.value=t.diffuseRoughness,t.diffuseRoughnessMap&&(e.diffuseRoughnessMap.value=t.diffuseRoughnessMap,n(t.diffuseRoughnessMap,e.diffuseRoughnessMapTransform))),t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.retroreflectivity>0&&(e.retroreflectivity.value=t.retroreflectivity),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessMinimum,e.iridescenceThicknessMaximum.value=t.iridescenceThicknessMaximum,t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}return{refreshFogUniforms:function(t,n){n.color.getRGB(t.fogColor.value,cp(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)},refreshMaterialUniforms:function(e,c,l,u,d){c.isNodeMaterial?c.uniformsNeedUpdate=!1:c.isMeshBasicMaterial?r(e,c):c.isMeshLambertMaterial?(r(e,c),c.envMap&&(e.envMapIntensity.value=c.envMapIntensity)):c.isMeshToonMaterial?(r(e,c),function(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}(e,c)):c.isMeshPhongMaterial?(r(e,c),function(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}(e,c),c.envMap&&(e.envMapIntensity.value=c.envMapIntensity)):c.isMeshStandardMaterial?(r(e,c),o(e,c),c.isMeshPhysicalMaterial&&s(e,c,d)):c.isMeshMatcapMaterial?(r(e,c),function(e,t){t.matcap&&(e.matcap.value=t.matcap)}(e,c)):c.isMeshDepthMaterial?r(e,c):c.isMeshDistanceMaterial?(r(e,c),function(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}(e,c)):c.isMeshNormalMaterial?r(e,c):c.isLineBasicMaterial?(function(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}(e,c),c.isLineDashedMaterial&&function(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}(e,c)):c.isPointsMaterial?i(e,c,l,u):c.isSpriteMaterial?a(e,c):c.isShadowMaterial?(e.color.value.copy(c.color),e.opacity.value=c.opacity):c.isShaderMaterial&&(c.uniformsNeedUpdate=!1)}}}function C2(e,t,n,r){let i={},a={};function o(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let e=0,t=r.length;e<t;e++){let t=r[e];if(Array.isArray(t))for(let n=0,r=t.length;n<r;n++)s(t[n],e,n,a);else s(t,e,0,a)}e.bindBuffer(e.UNIFORM_BUFFER,null)}function s(t,n,r,i){if(l(t,n,r,i)===!0){let n=t.__offset,r=t.value;if(Array.isArray(r)){let e=0;for(let n=0;n<r.length;n++){let i=r[n],a=f(i,!0);c(i,t.__data,e),e+=a.storage/Float32Array.BYTES_PER_ELEMENT}}else c(r,t.__data,0);e.bufferSubData(e.UNIFORM_BUFFER,n,t.__data)}}function c(e,t,n){typeof e==`number`||typeof e==`boolean`?t[n]=e:e.isMatrix3?(t[n]=e.elements[0],t[n+1]=e.elements[1],t[n+2]=e.elements[2],t[n+3]=0,t[n+4]=e.elements[3],t[n+5]=e.elements[4],t[n+6]=e.elements[5],t[n+7]=0,t[n+8]=e.elements[6],t[n+9]=e.elements[7],t[n+10]=e.elements[8],t[n+11]=0):ArrayBuffer.isView(e)?t.set(e.subarray(0,t.length-n),n):e.toArray(t,n)}function l(e,t,n,r){let i=e.value,a=t+`_`+n;if(Array.isArray(i)){r[a]===void 0&&(r[a]=[]);let e=r[a],t=!1;for(let n=0;n<i.length;n++)u(i[n],e,n)===!0&&(t=!0);return t}return u(i,r,a)}function u(e,t,n){if(t[n]===void 0)return t[n]=typeof e==`number`||typeof e==`boolean`?e:ArrayBuffer.isView(e)?e.slice():e.clone(),!0;{let r=t[n];if(typeof e==`number`||typeof e==`boolean`){if(r!==e)return t[n]=e,!0}else if(ArrayBuffer.isView(e))return!0;else if(r.equals(e)===!1)return r.copy(e),!0}return!1}function d(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let i=0,a=r.length;i<a;i++){let a=r[i],o=Array.isArray(a.value)?a.value:[a.value],s=Array.isArray(t[e])||Array.isArray(a.value),c=n;for(let e=0,t=o.length;e<t;e++){let t=f(o[e],s),r=n%16,i=r%t.boundary,a=r+i;n+=i,a!==0&&16-a<t.storage&&(n+=16-a),e===0&&(c=n),n+=t.storage}a.__data=new(a.type===`int`?Int32Array:a.type===`uint`?Uint32Array:Float32Array)((n-c)/Float32Array.BYTES_PER_ELEMENT),a.__offset=c}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}function f(e,t){let n={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(n.boundary=4,n.storage=4):e.isVector2?(n.boundary=8,n.storage=8):e.isVector3||e.isColor?(n.boundary=16,n.storage=12):e.isVector4?(n.boundary=16,n.storage=16):e.isMatrix3?(n.boundary=16,n.storage=48):e.isMatrix4?(n.boundary=16,n.storage=64):e.isTexture?z(`WebGLRenderer: Texture samplers can not be part of an uniforms group.`):ArrayBuffer.isView(e)?(n.boundary=16,n.storage=e.byteLength):z(`WebGLRenderer: Unsupported uniform value type.`,e),t===!0&&(n.boundary=16,n.storage=Math.ceil(n.storage/16)*16),n}function p(t){let n=t.target;n.removeEventListener(`dispose`,p),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}return{bind:function(e,t){let n=t.program;r.uniformBlockBinding(e,n,i[e.id])},update:function(n,s){let c=i[n.id];c===void 0&&(d(n),c=function(t){let n=e.createBuffer(),r=t.__size,i=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,n),e.bufferData(e.UNIFORM_BUFFER,r,i),e.bindBuffer(e.UNIFORM_BUFFER,null),n}(n),i[n.id]=c,n.addEventListener(`dispose`,p));let l=s.program;r.updateUBOMapping(n,l);let u=t.render.frame;a[n.id]!==u&&(o(n),a[n.id]=u)},dispose:function(){for(let t in i)e.deleteBuffer(i[t]);i={},a={}}}}var w2=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),T2=null;function E2(){return T2===null&&(T2=new xc(w2,16,16,ne,w),T2.name=`DFG_LUT`,T2.minFilter=m,T2.magFilter=m,T2.wrapS=l,T2.wrapT=l,T2.generateMipmaps=!1,T2.needsUpdate=!0),T2}var e4=class{constructor(e={}){let{canvas:t=rn(),context:n=null,depth:r=!0,stencil:i=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:s=!0,preserveDrawingBuffer:c=!1,powerPreference:l=`default`,failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:d=!1,outputBufferType:f=_}=e;this.isWebGLRenderer=!0;let p;if(n!==null){if(typeof WebGLRenderingContext<`u`&&n instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);p=n.getContextAttributes().alpha}else p=a;let m=f,h=new Set([ie,re,te]),v=new Set([_,S,b,D,T,E]),y=new Uint32Array(4),x=new Int32Array(4),C={textures:[],min:[],max:[],resolution:[],intensity:[]},O=null,k=null,A=[],j=[],M=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=0,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let N=this,ee=!1,P=null,ne=null,ae=null,oe=null;this._outputColorSpace=yt;let se=0,ce=0,le=null,ue=-1,de=null,fe=new G,pe=new G,me=null,he=new q(0),ge=0,_e=t.width,ve=t.height,ye=1,be=null,xe=null,Se=new G(0,0,_e,ve),Ce=new G(0,0,_e,ve),we=!1,Te=new ul,Ee=new fl,et=!1,tt=!1,nt=new K,rt=new U,it=new G,at={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},ot=!1;function st(){return le===null?ye:1}let F=n;function ct(e,n){return t.getContext(e,n)}let lt,ut,I,dt,L,R,ft,pt,mt,ht,gt,_t,vt,bt,xt,St,Ct,wt,Tt,en,tn,nn,an;try{let e={alpha:!0,depth:r,stencil:i,antialias:o,premultipliedAlpha:s,preserveDrawingBuffer:c,powerPreference:l,failIfMajorPerformanceCaveat:u};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r188`),t.addEventListener(`webglcontextlost`,un,!1),t.addEventListener(`webglcontextrestored`,dn,!1),t.addEventListener(`webglcontextcreationerror`,fn,!1),F===null){let t=`webgl2`;if((F=ct(t,e))===null)throw ct(t)?Error(`THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.`):Error(`THREE.WebGLRenderer: Error creating WebGL context.`)}sn()}catch(e){throw t.removeEventListener(`webglcontextlost`,un,!1),t.removeEventListener(`webglcontextrestored`,dn,!1),t.removeEventListener(`webglcontextcreationerror`,fn,!1),B(`WebGLRenderer: `+e.message),e}function sn(){lt=new t1(F),lt.init(),tn=new h2(F,lt),ut=new p_(F,lt,e,tn),I=new p2(F,lt),ut.reversedDepthBuffer&&d&&I.buffers.depth.setReversed(!0),ne=F.createFramebuffer(),ae=F.createFramebuffer(),oe=F.createFramebuffer(),dt=new i1(F),L=new by,R=new m2(F,lt,I,L,ut,tn,dt),ft=new e1(N),pt=new xg(F),nn=new d_(F,pt),mt=new n1(F,pt,dt,nn),ht=new o1(F,mt,pt,nn,dt),wt=new a1(F,ut,R),xt=new m_(L),gt=new yy(N,ft,lt,ut,nn,xt),_t=new S2(N,L),vt=new wy,bt=new i2(lt),Ct=new u_(N,ft,I,ht,p,s),St=new f2(N,ht,ut),an=new C2(F,dt,ut,I),Tt=new f_(F,lt,dt),en=new r1(F,lt,dt),dt.programs=gt.programs,N.capabilities=ut,N.extensions=lt,N.properties=L,N.renderLists=vt,N.shadowMap=St,N.state=I,N.info=dt}m!==1009&&(M=new c1(m,t.width,t.height,o,r,i));let cn=new y2(N,F);this.xr=cn,this.getContext=function(){return F},this.getContextAttributes=function(){return F.getContextAttributes()},this.forceContextLoss=function(){let e=lt.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=lt.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return ye},this.setPixelRatio=function(e){e!==void 0&&e!==ye&&(ye=e,this.setSize(_e,ve,!1))},this.getSize=function(e){return e.set(_e,ve)},this.setSize=function(e,n,r=!0){cn.isPresenting?z(`WebGLRenderer: Can't change size while VR device is presenting.`):(_e=e,ve=n,t.width=Math.floor(e*ye),t.height=Math.floor(n*ye),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),M!==null&&M.setSize(t.width,t.height),this.setViewport(0,0,e,n))},this.getDrawingBufferSize=function(e){return e.set(_e*ye,ve*ye).floor()},this.setDrawingBufferSize=function(e,n,r){_e=e,ve=n,ye=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),M!==null&&M.setSize(t.width,t.height),this.setViewport(0,0,e,n)},this.setEffects=function(e){if(m===1009)B(`WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.`);else{if(e){for(let t=0;t<e.length;t++)if(e[t].isOutputPass===!0){z(`WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.`);break}}M.setEffects(e||[])}},this.getCurrentViewport=function(e){return e.copy(fe)},this.getViewport=function(e){return e.copy(Se)},this.setViewport=function(e,t,n,r){e.isVector4?Se.set(e.x,e.y,e.z,e.w):Se.set(e,t,n,r),I.viewport(fe.copy(Se).multiplyScalar(st()).round())},this.getScissor=function(e){return e.copy(Ce)},this.setScissor=function(e,t,n,r){e.isVector4?Ce.set(e.x,e.y,e.z,e.w):Ce.set(e,t,n,r),I.scissor(pe.copy(Ce).multiplyScalar(st()).round())},this.getScissorTest=function(){return we},this.setScissorTest=function(e){I.setScissorTest(we=e)},this.setOpaqueSort=function(e){be=e},this.setTransparentSort=function(e){xe=e},this.getClearColor=function(e){return e.copy(Ct.getClearColor())},this.setClearColor=function(){Ct.setClearColor(...arguments)},this.getClearAlpha=function(){return Ct.getClearAlpha()},this.setClearAlpha=function(){Ct.setClearAlpha(...arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(le!==null){let t=le.texture.format;e=h.has(t)}if(e){let e=le.texture.type,t=v.has(e),n=Ct.getClearColor(),r=Ct.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(y[0]=i,y[1]=a,y[2]=o,y[3]=r,F.clearBufferuiv(F.COLOR,0,y)):(x[0]=i,x[1]=a,x[2]=o,x[3]=r,F.clearBufferiv(F.COLOR,0,x))}else r|=F.COLOR_BUFFER_BIT}t&&(r|=F.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),n&&(r|=F.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(0xffffffff)),r!==0&&F.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(e){e.setRenderer(this),P=e},this.dispose=function(){t.removeEventListener(`webglcontextlost`,un,!1),t.removeEventListener(`webglcontextrestored`,dn,!1),t.removeEventListener(`webglcontextcreationerror`,fn,!1),M!==null&&M.dispose(),Ct.dispose(),vt.dispose(),bt.dispose(),R.dispose(),L.dispose(),ft.dispose(),ht.dispose(),mt.dispose(),nn.dispose(),an.dispose(),gt.dispose(),cn.dispose(),cn.removeEventListener(`sessionstart`,gn),cn.removeEventListener(`sessionend`,V),_n.stop()};function un(e){e.preventDefault(),on(`WebGLRenderer: Context Lost.`),ee=!0}function dn(){on(`WebGLRenderer: Context Restored.`),ee=!1;let e=dt.autoReset,t=St.enabled,n=St.autoUpdate,r=St.needsUpdate,i=St.type;sn(),dt.autoReset=e,St.enabled=t,St.autoUpdate=n,St.needsUpdate=r,St.type=i}function fn(e){B(`WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function pn(e){let t=e.target;t.removeEventListener(`dispose`,pn),function(e){(function(e){let t=L.get(e).programs;t!==void 0&&(t.forEach(function(e){gt.releaseProgram(e)}),e.isShaderMaterial||e.isNodeMaterial)&&gt.releaseShaderCache(e)})(e),L.remove(e)}(t)}this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=at);let o=i.isMesh&&i.matrixWorld.determinantAffine()<0,s=W(e,t,n,r,i);I.setMaterial(r,o);let c=n.index,l=1;if(r.wireframe===!0){if((c=mt.getWireframeAttribute(n))===void 0)return;l=2}let u=n.drawRange,d=n.attributes.position,f=u.start*l,p=(u.start+u.count)*l;a!==null&&(f=Math.max(f,a.start*l),p=Math.min(p,(a.start+a.count)*l)),c===null?d!=null&&(f=Math.max(f,0),p=Math.min(p,d.count)):(f=Math.max(f,0),p=Math.min(p,c.count));let m=p-f;if(m<0||m===1/0)return;nn.setup(i,r,s,n,c);let h,g=Tt;if(c!==null&&(h=pt.get(c),(g=en).setIndex(h)),i.isMesh)r.wireframe===!0?(I.setLineWidth(r.wireframeLinewidth*st()),g.setMode(F.LINES)):g.setMode(F.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),I.setLineWidth(e*st()),i.isLineSegments?g.setMode(F.LINES):i.isLineLoop?g.setMode(F.LINE_LOOP):g.setMode(F.LINE_STRIP)}else i.isPoints?g.setMode(F.POINTS):i.isSprite&&g.setMode(F.TRIANGLES);if(i.isBatchedMesh){if(lt.get(`WEBGL_multi_draw`))g.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=c?pt.get(c).bytesPerElement:1,o=L.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(F,`_gl_DrawID`,r),g.render(e[r]/a,t[r])}}else if(i.isInstancedMesh)g.renderInstances(f,m,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);g.renderInstances(f,m,t)}else g.render(f,m)};function mn(e,t,n,r){P!==null&&e.isNodeMaterial&&P.setObject(r,e),et===!0&&xt.setState(e,n,!1),e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,H(e,t,r),e.side=0,e.needsUpdate=!0,H(e,t,r),e.side=2):H(e,t,r)}this.compile=function(e,t,n=null){n===null&&(n=e),P!==null&&P.renderStart(e,t,n),k=bt.get(n),k.init(t),j.push(k),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(k.pushLight(e),e.castShadow&&k.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(k.pushLight(e),e.castShadow&&k.pushShadow(e))}),k.setupLights(),P!==null&&P.updateLights(k.state.lightsArray),tt=this.localClippingEnabled,(et=xt.init(this.clippingPlanes,tt))===!0&&xt.setGlobalState(this.clippingPlanes,t),P!==null&&St.render(k.state.shadowsArray,n,t);let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let i=e.material;if(i){if(Array.isArray(i))for(let a=0;a<i.length;a++){let o=i[a];mn(o,n,t,e),r.add(o)}else mn(i,n,t,e),r.add(i)}}),k=j.pop(),P!==null&&P.renderEnd(),r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){r.forEach(function(e){let t=L.get(e).currentProgram;(t===void 0||t.isReady())&&r.delete(e)}),r.size===0?t(e):setTimeout(n,10)}lt.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let hn=null;function gn(){_n.stop()}function V(){_n.start()}let _n=new bg;_n.setAnimationLoop(function(e){hn&&hn(e)}),typeof self<`u`&&_n.setContext(self),this.setAnimationLoop=function(e){hn=e,cn.setAnimationLoop(e),e===null?_n.stop():_n.start()},cn.addEventListener(`sessionstart`,gn),cn.addEventListener(`sessionend`,V),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){B(`WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(ee===!0)return;P!==null&&P.renderStart(e,t);let n=cn.enabled===!0&&cn.isPresenting===!0,r=M!==null&&(le===null||n)&&M.begin(N,le);if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),cn.enabled===!0&&cn.isPresenting===!0&&(M===null||M.isCompositing()===!1)&&(cn.cameraAutoUpdate===!0&&cn.updateCamera(t),t=cn.getCamera()),e.isScene===!0&&e.onBeforeRender(N,e,t,le),k=bt.get(e,j.length),k.init(t),k.state.textureUnits=R.getTextureUnits(),j.push(k),nt.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),t.isArrayCamera?Ee.setFromArrayCamera(t):Te.setFromProjectionMatrix(nt,Et,t.reversedDepth),tt=this.localClippingEnabled,et=xt.init(this.clippingPlanes,tt),O=vt.get(e,A.length),O.init(),A.push(O),this.info.render.frame++,cn.enabled===!0&&cn.isPresenting===!0){let e=N.xr.getDepthSensingMesh();e!==null&&vn(e,t,-1/0,N.sortObjects)}vn(e,t,0,N.sortObjects),O.finish(),P!==null&&P.updateLights(k.state.lightsArray),N.sortObjects===!0&&O.sort(be,xe),(ot=cn.enabled===!1||cn.isPresenting===!1||cn.hasDepthSensing()===!1)&&Ct.addToRenderList(O,e),this.info.autoReset===!0&&this.info.reset(),et===!0&&xt.beginShadows();let i=k.state.shadowsArray;if(St.render(i,e,t),et===!0&&xt.endShadows(),(r&&M.hasRenderPass())===!1){let n=O.opaque,r=O.transmissive;if(k.setupLights(),t.isArrayCamera){let i=t.cameras;if(r.length>0)for(let t=0,a=i.length;t<a;t++)bn(n,r,e,i[t]);ot&&Ct.render(e);for(let t=0,n=i.length;t<n;t++){let n=i[t];yn(O,e,n,n.viewport)}}else r.length>0&&bn(n,r,e,t),ot&&Ct.render(e),yn(O,e,t)}le!==null&&ce===0&&(R.updateMultisampleRenderTarget(le),R.updateRenderTargetMipmap(le)),r&&M.end(N),e.isScene===!0&&e.onAfterRender(N,e,t),nn.resetDefaultState(),ue=-1,de=null,j.pop(),j.length>0?(k=j[j.length-1],R.setTextureUnits(k.state.textureUnits),et===!0&&xt.setGlobalState(N.clippingPlanes,k.state.camera)):k=null,A.pop(),O=A.length>0?A[A.length-1]:null,P!==null&&P.renderEnd()};function vn(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLight)k.pushLight(e),e.castShadow&&k.pushShadow(e);else if(e.isSprite){let i=t.isArrayCamera?Ee:Te;if(!e.frustumCulled||e.intersectsFrustum(i)){r&&it.setFromMatrixPosition(e.matrixWorld).applyMatrix4(nt);let i=ht.update(e),a=e.material;a.visible&&O.push(e,i,a,n,it.z,null,t)}}else if(e.isMesh||e.isLine||e.isPoints){let i=t.isArrayCamera?Ee:Te;if(!e.frustumCulled||e.intersectsFrustum(i)){let i=ht.update(e),a=e.material;if(r&&(e.boundingSphere===void 0?(i.boundingSphere===null&&i.computeBoundingSphere(),it.copy(i.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),it.copy(e.boundingSphere.center)),it.applyMatrix4(e.matrixWorld).applyMatrix4(nt)),Array.isArray(a)){let r=i.groups;for(let o=0,s=r.length;o<s;o++){let s=r[o],c=a[s.materialIndex];c&&c.visible&&O.push(e,i,c,n,it.z,s,t)}}else a.visible&&O.push(e,i,a,n,it.z,null,t)}}}let i=e.children;for(let e=0,a=i.length;e<a;e++)vn(i[e],t,n,r)}function yn(e,t,n,r){let{opaque:i,transmissive:a,transparent:o}=e;k.setupLightsView(n),et===!0&&xt.setGlobalState(N.clippingPlanes,n),r&&I.viewport(fe.copy(r)),i.length>0&&xn(i,t,n),a.length>0&&xn(a,t,n),o.length>0&&xn(o,t,n),I.buffers.depth.setTest(!0),I.buffers.depth.setMask(!0),I.buffers.color.setMask(!0),I.setPolygonOffset(!1)}function bn(e,t,n,r){if((n.isScene===!0?n.overrideMaterial:null)!==null)return;if(k.state.transmissionRenderTarget[r.id]===void 0){let e=lt.has(`EXT_color_buffer_half_float`)||lt.has(`EXT_color_buffer_float`);k.state.transmissionRenderTarget[r.id]=new hr(1,1,{generateMipmaps:!0,type:e?w:_,minFilter:g,samples:Math.max(4,ut.samples),stencilBuffer:i,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:rr.workingColorSpace})}let a=k.state.transmissionRenderTarget[r.id],o=r.viewport||fe;a.setSize(o.z*N.transmissionResolutionScale,o.w*N.transmissionResolutionScale);let s=N.getRenderTarget(),c=N.getActiveCubeFace(),l=N.getActiveMipmapLevel();N.setRenderTarget(a),N.getClearColor(he),(ge=N.getClearAlpha())<1&&N.setClearColor(0xffffff,.5),N.clear(),ot&&Ct.render(n);let u=N.toneMapping;N.toneMapping=0;let d=r.viewport;if(r.viewport!==void 0&&(r.viewport=void 0),k.setupLightsView(r),et===!0&&xt.setGlobalState(N.clippingPlanes,r),xn(e,n,r),R.updateMultisampleRenderTarget(a),R.updateRenderTargetMipmap(a),lt.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let i=0,a=t.length;i<a;i++){let{object:a,geometry:o,material:s,group:c}=t[i];if(s.side===2&&a.layers.test(r.layers)){let t=s.side;s.side=1,s.needsUpdate=!0,Sn(a,n,r,o,s,c),s.side=t,s.needsUpdate=!0,e=!0}}e===!0&&(R.updateMultisampleRenderTarget(a),R.updateRenderTargetMipmap(a))}N.setRenderTarget(s,c,l),N.setClearColor(he,ge),d!==void 0&&(r.viewport=d),N.toneMapping=u}function xn(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],{object:o,geometry:s,group:c}=a,l=a.material;l.allowOverride===!0&&r!==null&&(l=r),o.layers.test(n.layers)&&Sn(o,t,n,s,l,c)}}function Sn(e,t,n,r,i,a){P!==null&&i.isNodeMaterial&&P.setObject(e,i),e.onBeforeRender(N,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(N,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,N.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,N.renderBufferDirect(n,t,r,i,e,a),i.side=2):N.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(N,t,n,r,i,a)}function Cn(e){let t=0;for(let n of e)n.texture!==null&&t++;return t}function H(e,t,n){t.isScene!==!0&&(t=at);let r=L.get(e),i=k.state.lights,a=k.state.shadowsArray,o=i.state.version,s=gt.getParameters(e,i.state,a,t,n,k.state.lightProbeGridArray),c=gt.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial||e.isMeshLambertMaterial||e.isMeshPhongMaterial?t.environment:null,r.fog=t.fog;let u=e.isMeshStandardMaterial||e.isMeshLambertMaterial&&!e.envMap||e.isMeshPhongMaterial&&!e.envMap;r.envMap=ft.get(e.envMap||r.environment,u),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,pn),l=new Map,r.programs=l,r.programVariants=new Map);let d=l.get(c);if(d!==void 0){if(r.currentProgram===d&&r.lightsStateVersion===o)return En(e,s),d}else s.uniforms=gt.getUniforms(e),P!==null&&e.isNodeMaterial&&P.build(e,n,s),e.onBeforeCompile(s,N),d=gt.acquireProgram(s,c),l.set(c,d),r.uniforms=s.uniforms;let f=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(f.clippingPlanes=xt.uniform),En(e,s),r.needsLights=e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0,r.lightsStateVersion=o,r.needsLights&&(f.ambientLightColor.value=i.state.ambient,f.sunLights.value=i.state.sun,f.sunLightShadows.value=i.state.sunShadow,f.directionalLights.value=i.state.directional,f.directionalLightShadows.value=i.state.directionalShadow,f.spotLights.value=i.state.spot,f.spotLightShadows.value=i.state.spotShadow,f.rectAreaLights.value=i.state.rectArea,f.ltc_1.value=i.state.rectAreaLTC1,f.ltc_2.value=i.state.rectAreaLTC2,f.pointLights.value=i.state.point,f.pointLightShadows.value=i.state.pointShadow,f.hemisphereLights.value=i.state.hemi,f.sunShadowMatrix.value=i.state.sunShadowMatrix,f.sunShadowCascade.value=i.state.sunShadowCascade,f.directionalShadowMatrix.value=i.state.directionalShadowMatrix,f.spotLightMatrix.value=i.state.spotLightMatrix,f.spotLightMap.value=i.state.spotLightMap,f.pointShadowMatrix.value=i.state.pointShadowMatrix),r.numLightProbeGrids=Cn(k.state.lightProbeGridArray),r.currentProgram=d,r.uniformsList=null,d}function wn(e,t,n,r,i){let a=L.get(e),o=a.currentProgram.id+`,`+r+`,`+i,s=a.programVariants.get(o);return s===void 0?(s=H(e,t,n),a.programVariants.set(o,s)):(a.currentProgram=s,a.uniformsList=null,a.outputColorSpace=r,a.toneMapping=i),s}function Tn(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=_v.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function En(e,t){let n=L.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function W(e,t,n,r,i){t.isScene!==!0&&(t=at),R.resetTextureUnits();let a=t.fog,o=r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial?t.environment:null,s=le===null?N.outputColorSpace:le.isXRRenderTarget===!0?le.texture.colorSpace:rr.workingColorSpace,c=r.isMeshStandardMaterial||r.isMeshLambertMaterial&&!r.envMap||r.isMeshPhongMaterial&&!r.envMap,l=ft.get(r.envMap||o,c),u=r.vertexColors===!0&&!!n.attributes.color&&n.attributes.color.itemSize===4,d=!!n.attributes.tangent&&(!!r.normalMap||r.anisotropy>0),f=!!n.morphAttributes.position,p=!!n.morphAttributes.normal,m=!!n.morphAttributes.color,h=0;r.toneMapped&&(le===null||le.isXRRenderTarget===!0)&&(h=N.toneMapping);let g=n.morphAttributes.position||n.morphAttributes.normal||n.morphAttributes.color,_=g===void 0?0:g.length,v=L.get(r),y=k.state.lights;if(et===!0&&(tt===!0||e!==de)){let t=e===de&&r.id===ue;xt.setState(r,e,t)}let b=!1,x=!1;r.version===v.__version?v.needsLights&&v.lightsStateVersion!==y.state.version||i.isBatchedMesh&&v.batching===!1||!i.isBatchedMesh&&v.batching===!0||i.isBatchedMesh&&v.batchingColor===!0&&i._colorsTexture===null||i.isBatchedMesh&&v.batchingColor===!1&&i._colorsTexture!==null||i.isInstancedMesh&&v.instancing===!1||!i.isInstancedMesh&&v.instancing===!0||i.isSkinnedMesh&&v.skinning===!1||!i.isSkinnedMesh&&v.skinning===!0||i.isInstancedMesh&&v.instancingColor===!0&&i.instanceColor===null||i.isInstancedMesh&&v.instancingColor===!1&&i.instanceColor!==null||i.isInstancedMesh&&v.instancingMorph===!0&&i.morphTexture===null||i.isInstancedMesh&&v.instancingMorph===!1&&i.morphTexture!==null?b=!0:v.envMap===l?r.fog===!0&&v.fog!==a||v.numClippingPlanes!==void 0&&(v.numClippingPlanes!==xt.numPlanes||v.numIntersection!==xt.numIntersection)?b=!0:v.vertexAlphas===u&&v.vertexTangents===d&&v.morphTargets===f&&v.morphNormals===p&&v.morphColors===m&&v.morphTargetsCount===_&&v.numLightProbeGrids===Cn(k.state.lightProbeGridArray)?(v.outputColorSpace!==s||v.toneMapping!==h)&&(x=!0):b=!0:b=!0:(b=!0,v.__version=r.version);let S=v.currentProgram;(b===!0||x===!0)&&(S=x===!0?wn(r,t,i,s,h):H(r,t,i),P&&r.isNodeMaterial&&P.onUpdateProgram(r,S,v));let w=!1,T=!1,E=!1,D=S.getUniforms(),O=v.uniforms;if(I.useProgram(S.program)&&(E=T=w=!0),r.id!==ue&&(ue=r.id,T=!0),w||de!==e){I.buffers.depth.getReversed()&&e.reversedDepth!==!0&&(e._reversedDepth=!0,e.updateProjectionMatrix()),D.setValue(F,`projectionMatrix`,e.projectionMatrix),D.setValue(F,`viewMatrix`,e.matrixWorldInverse);let t=D.map.cameraPosition;t!==void 0&&t.setValue(F,rt.setFromMatrixPosition(e.matrixWorld)),ut.logarithmicDepthBuffer&&D.setValue(F,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(r.isMeshPhongMaterial||r.isMeshToonMaterial||r.isMeshLambertMaterial||r.isMeshBasicMaterial||r.isMeshStandardMaterial||r.isShaderMaterial)&&D.setValue(F,`isOrthographic`,e.isOrthographicCamera===!0),de!==e&&(de=e,E=T=!0)}if(v.needsLights&&(y.state.sunShadowMap.length>0&&D.setValue(F,`sunShadowMap`,y.state.sunShadowMap,R),y.state.directionalShadowMap.length>0&&D.setValue(F,`directionalShadowMap`,y.state.directionalShadowMap,R),y.state.spotShadowMap.length>0&&D.setValue(F,`spotShadowMap`,y.state.spotShadowMap,R),y.state.pointShadowMap.length>0&&D.setValue(F,`pointShadowMap`,y.state.pointShadowMap,R)),i.isSkinnedMesh){D.setOptional(F,i,`bindMatrix`),D.setOptional(F,i,`bindMatrixInverse`);let e=i.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),D.setValue(F,`boneTexture`,e.boneTexture,R))}i.isBatchedMesh&&(D.setOptional(F,i,`batchingTexture`),D.setValue(F,`batchingTexture`,i._matricesTexture,R),D.setOptional(F,i,`batchingIdTexture`),D.setValue(F,`batchingIdTexture`,i._indirectTexture,R),D.setOptional(F,i,`batchingColorTexture`),i._colorsTexture!==null&&D.setValue(F,`batchingColorTexture`,i._colorsTexture,R));let A=n.morphAttributes;if((A.position!==void 0||A.normal!==void 0||A.color!==void 0)&&wt.update(i,n,S),(T||v.receiveShadow!==i.receiveShadow)&&(v.receiveShadow=i.receiveShadow,D.setValue(F,`receiveShadow`,i.receiveShadow)),(r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial)&&r.envMap===null&&t.environment!==null&&(O.envMapIntensity.value=t.environmentIntensity),O.dfgLUT!==void 0&&(O.dfgLUT.value=E2()),T){if(D.setValue(F,`toneMappingExposure`,N.toneMappingExposure),v.needsLights&&er(O,E),a&&r.fog===!0&&_t.refreshFogUniforms(O,a),_t.refreshMaterialUniforms(O,r,ye,ve,k.state.transmissionRenderTarget[e.id]),v.needsLights&&v.numLightProbeGrids>0){let e=C,t=0;for(let n of k.state.lightProbeGridArray)n.texture!==null&&(e.textures[t]=n.texture,e.min[t]=n.boundingBox.min,e.max[t]=n.boundingBox.max,e.resolution[t]=n.resolution,e.intensity[t]=n.intensity,t++);for(let n in e)e[n].length=t;O.probesSH.value=e.textures,O.probesMin.value=e.min,O.probesMax.value=e.max,O.probesResolution.value=e.resolution,O.probesIntensity.value=e.intensity}_v.upload(F,Tn(v),O,R)}if(r.isShaderMaterial&&r.uniformsNeedUpdate===!0&&(_v.upload(F,Tn(v),O,R),r.uniformsNeedUpdate=!1),r.isSpriteMaterial&&D.setValue(F,`center`,i.center),D.setValue(F,`modelViewMatrix`,i.modelViewMatrix),D.setValue(F,`normalMatrix`,i.normalMatrix),D.setValue(F,`modelMatrix`,i.matrixWorld),r.uniformsGroups!==void 0){let e=r.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];an.update(n,S),an.bind(n,S)}}return S}function er(e,t){e.ambientLightColor.needsUpdate=t,e.sunLights.needsUpdate=t,e.sunLightShadows.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}this.getActiveCubeFace=function(){return se},this.getActiveMipmapLevel=function(){return ce},this.getRenderTarget=function(){return le},this.setRenderTargetTextures=function(e,t,n){let r=L.get(e);r.__autoAllocateDepthBuffer=e.resolveDepthBuffer===!1,r.__autoAllocateDepthBuffer===!1&&(r.__useRenderToTexture=!1),L.get(e.texture).__webglTexture=t,L.get(e.depthTexture).__webglTexture=r.__autoAllocateDepthBuffer?void 0:n,r.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(e,t){let n=L.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0},this.setRenderTarget=function(e,t=0,n=0){le=e,se=t,ce=n;let r=null,i=!1,a=!1;if(e){let o=L.get(e);if(o.__useDefaultFramebuffer!==void 0){I.bindFramebuffer(F.FRAMEBUFFER,o.__webglFramebuffer),fe.copy(e.viewport),pe.copy(e.scissor),me=e.scissorTest,I.viewport(fe),I.scissor(pe),I.setScissorTest(me),ue=-1;return}if(o.__webglFramebuffer===void 0)R.setupRenderTarget(e);else if(o.__hasExternalTextures)R.rebindTextures(e,L.get(e.texture).__webglTexture,L.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(o.__boundDepthTexture!==t){if(t!==null&&L.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.`);R.setupDepthRenderbuffer(e)}}let s=e.texture;(s.isData3DTexture||s.isDataArrayTexture||s.isCompressedArrayTexture)&&(a=!0);let c=L.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(r=Array.isArray(c[t])?c[t][n]:c[t],i=!0):r=e.samples>0&&R.useMultisampledRTT(e)===!1?L.get(e).__webglMultisampledFramebuffer:Array.isArray(c)?c[n]:c,fe.copy(e.viewport),pe.copy(e.scissor),me=e.scissorTest}else fe.copy(Se).multiplyScalar(ye).round(),pe.copy(Ce).multiplyScalar(ye).round(),me=we;if(n!==0&&(r=ne),I.bindFramebuffer(F.FRAMEBUFFER,r)&&I.drawBuffers(e,r),I.viewport(fe),I.scissor(pe),I.setScissorTest(me),i){let r=L.get(e.texture);F.framebufferTexture2D(F.FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(a){let r=t;for(let t=0;t<e.textures.length;t++){let i=L.get(e.textures[t]);F.framebufferTextureLayer(F.FRAMEBUFFER,F.COLOR_ATTACHMENT0+t,i.__webglTexture,n,r)}}else if(e!==null&&n!==0){let t=L.get(e.texture);F.framebufferTexture2D(F.FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_2D,t.__webglTexture,n)}ue=-1};function tr(e){let t=L.get(e);return(t.__readFormat!==e.format||t.__readType!==e.type)&&(t.__readFormat=e.format,t.__readType=e.type,t.__formatReadable=ut.textureFormatReadable(e.format),t.__typeReadable=ut.textureTypeReadable(e.type)),t}this.readRenderTargetPixels=function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget)){B(`WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let c=L.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o]),Array.isArray(c)&&(c=c[0]),c){let o=I.getBoundFramebuffer(F.READ_FRAMEBUFFER);I.bindFramebuffer(F.READ_FRAMEBUFFER,c);try{let o=e.textures[s],c=o.format,l=o.type;e.textures.length>1&&F.readBuffer(F.COLOR_ATTACHMENT0+s);let u=tr(o);if(u.__formatReadable===!1){B(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(u.__typeReadable===!1){B(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&F.readPixels(t,n,r,i,tn.convert(c),tn.convert(l),a)}finally{I.bindFramebuffer(F.READ_FRAMEBUFFER,o)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let c=L.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o]),Array.isArray(c)&&(c=c[0]),c){if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){let o=I.getBoundFramebuffer(F.READ_FRAMEBUFFER);I.bindFramebuffer(F.READ_FRAMEBUFFER,c);let l=e.textures[s],u=l.format,d=l.type;e.textures.length>1&&F.readBuffer(F.COLOR_ATTACHMENT0+s);let f=tr(l);if(f.__formatReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(f.__typeReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);let p=F.createBuffer();F.bindBuffer(F.PIXEL_PACK_BUFFER,p),F.bufferData(F.PIXEL_PACK_BUFFER,a.byteLength,F.STREAM_READ),F.readPixels(t,n,r,i,tn.convert(u),tn.convert(d),0),F.bindBuffer(F.PIXEL_PACK_BUFFER,null),I.bindFramebuffer(F.READ_FRAMEBUFFER,o);let m=F.fenceSync(F.SYNC_GPU_COMMANDS_COMPLETE,0);return F.flush(),await ln(F,m,4),F.bindBuffer(F.PIXEL_PACK_BUFFER,p),F.getBufferSubData(F.PIXEL_PACK_BUFFER,0,a),F.bindBuffer(F.PIXEL_PACK_BUFFER,null),F.deleteBuffer(p),F.deleteSync(m),a}throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)}},this.copyFramebufferToTexture=function(e,t=null,n=0){let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;R.setTexture2D(e,0),I.activeTexture(F.TEXTURE0),F.copyTexSubImage2D(F.TEXTURE_2D,n,0,0,o,s,i,a),I.unbindTexture()},this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=0){let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(e.width*t),s=Math.floor(e.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,d=u=l=0}r===null?m=p=f=0:(f=r.x,p=r.y,m=r.z);let g=tn.convert(t.format),_=tn.convert(t.type),v;t.isData3DTexture?(R.setTexture3D(t,0),v=F.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(R.setTexture2DArray(t,0),v=F.TEXTURE_2D_ARRAY):(R.setTexture2D(t,0),v=F.TEXTURE_2D),I.activeTexture(F.TEXTURE0),I.pixelStorei(F.UNPACK_FLIP_Y_WEBGL,t.flipY),I.pixelStorei(F.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),I.pixelStorei(F.UNPACK_ALIGNMENT,t.unpackAlignment);let y=I.getParameter(F.UNPACK_ROW_LENGTH),b=I.getParameter(F.UNPACK_IMAGE_HEIGHT),x=I.getParameter(F.UNPACK_SKIP_PIXELS),S=I.getParameter(F.UNPACK_SKIP_ROWS),C=I.getParameter(F.UNPACK_SKIP_IMAGES);I.pixelStorei(F.UNPACK_ROW_LENGTH,h.width),I.pixelStorei(F.UNPACK_IMAGE_HEIGHT,h.height),I.pixelStorei(F.UNPACK_SKIP_PIXELS,l),I.pixelStorei(F.UNPACK_SKIP_ROWS,u),I.pixelStorei(F.UNPACK_SKIP_IMAGES,d);let w=e.isDataArrayTexture||e.isData3DTexture,T=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=L.get(e),r=L.get(t),h=L.get(n.__renderTarget),g=L.get(r.__renderTarget);I.bindFramebuffer(F.READ_FRAMEBUFFER,h.__webglFramebuffer),I.bindFramebuffer(F.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)w&&(F.framebufferTextureLayer(F.READ_FRAMEBUFFER,F.COLOR_ATTACHMENT0,L.get(e).__webglTexture,i,d+n),F.framebufferTextureLayer(F.DRAW_FRAMEBUFFER,F.COLOR_ATTACHMENT0,L.get(t).__webglTexture,a,m+n)),F.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,F.DEPTH_BUFFER_BIT,F.NEAREST);I.bindFramebuffer(F.READ_FRAMEBUFFER,null),I.bindFramebuffer(F.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||L.has(e)){let n=L.get(e),r=L.get(t);I.bindFramebuffer(F.READ_FRAMEBUFFER,ae),I.bindFramebuffer(F.DRAW_FRAMEBUFFER,oe);for(let e=0;e<c;e++)w?F.framebufferTextureLayer(F.READ_FRAMEBUFFER,F.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):F.framebufferTexture2D(F.READ_FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_2D,n.__webglTexture,i),T?F.framebufferTextureLayer(F.DRAW_FRAMEBUFFER,F.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):F.framebufferTexture2D(F.DRAW_FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_2D,r.__webglTexture,a),i===0?T?F.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):F.copyTexSubImage2D(v,a,f,p,l,u,o,s):F.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,F.COLOR_BUFFER_BIT,F.NEAREST);I.bindFramebuffer(F.READ_FRAMEBUFFER,null),I.bindFramebuffer(F.DRAW_FRAMEBUFFER,null)}else T?e.isDataTexture||e.isData3DTexture?F.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?F.compressedTexSubImage3D(v,a,f,p,m,h.width,h.height,c,g,h.data):F.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?F.texSubImage2D(F.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?F.compressedTexSubImage2D(F.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):F.texSubImage2D(F.TEXTURE_2D,a,f,p,o,s,g,_,h);I.pixelStorei(F.UNPACK_ROW_LENGTH,y),I.pixelStorei(F.UNPACK_IMAGE_HEIGHT,b),I.pixelStorei(F.UNPACK_SKIP_PIXELS,x),I.pixelStorei(F.UNPACK_SKIP_ROWS,S),I.pixelStorei(F.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps===!0&&t.mipmapsAutoUpdate===!0&&F.generateMipmap(v),I.unbindTexture()},this.initRenderTarget=function(e){L.get(e).__webglFramebuffer===void 0&&R.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?R.setTextureCube(e,0):e.isData3DTexture?R.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?R.setTexture2DArray(e,0):R.setTexture2D(e,0),I.unbindTexture()},this.resetState=function(){se=0,ce=0,le=null,I.reset(),nn.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return Et}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=rr._getDrawingBufferColorSpace(e),t.unpackColorSpace=rr._getUnpackColorSpace()}};function t4(e,t=!1){let n=e[0].index!==null,r=new Set(Object.keys(e[0].attributes)),i=new Set(Object.keys(e[0].morphAttributes)),a={},o={},s=e[0].morphTargetsRelative,c=new es;c.morphTargetsRelative=s;let l=0;for(let u=0;u<e.length;++u){let d=e[u],f=0,p=0;if(n!==(d.index!==null))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.`),null;for(let e in d.attributes){if(!r.has(e))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure "`+e+`" attribute exists among all geometries, or in none of them.`),null;a[e]===void 0&&(a[e]=[]),a[e].push(d.attributes[e]),f++}if(f!==r.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of attributes.`),null;if(s!==d.morphTargetsRelative)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. .morphTargetsRelative must be consistent throughout all geometries.`),null;for(let t in d.morphAttributes){if(!i.has(t))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`.  .morphAttributes must be consistent throughout all geometries.`),null;if(d.morphAttributes[t].length!==e[0].morphAttributes[t].length)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have the same number of morph targets for the "`+t+`" morph attribute.`),null;o[t]===void 0&&(o[t]=[]),o[t].push(d.morphAttributes[t]),p++}if(p!==i.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of morph attributes.`),null;if(t){let e;if(n)e=d.index.count;else if(d.attributes.position!==void 0)e=d.attributes.position.count;else return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. The geometry must have either an index or a position attribute`),null;c.addGroup(l,e,u),l+=e}}if(n){let t=0,n=[];for(let r=0;r<e.length;++r){let i=e[r].index;for(let e=0;e<i.count;++e)n.push(i.getX(e)+t);t+=e[r].attributes.position.count}c.setIndex(n)}for(let e in a){let t=n4(a[e]);if(!t)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` attribute.`),null;c.setAttribute(e,t)}for(let e in o){let t=o[e][0].length;if(t!==0){c.morphAttributes=c.morphAttributes||{},c.morphAttributes[e]=[];for(let n=0;n<t;++n){let t=[];for(let r=0;r<o[e].length;++r)t.push(o[e][r][n]);let r=n4(t);if(!r)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` morphAttribute.`),null;c.morphAttributes[e].push(r)}}}return c}function n4(e){let t,n,r,i=-1,a=0;for(let o=0;o<e.length;++o){let s=e[o];if(t===void 0&&(t=s.array.constructor),t!==s.array.constructor)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes.`),null;if(n===void 0&&(n=s.itemSize),n!==s.itemSize)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes.`),null;if(r===void 0&&(r=s.normalized),r!==s.normalized)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes.`),null;let c=s.isInterleavedBufferAttribute?C:s.gpuType;if(i===-1&&(i=c),i!==c)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes.`),null;a+=s.count*n}let o=new t(a),s=new lo(o,n,r),c=0;for(let t=0;t<e.length;++t){let r=e[t];if(r.isInterleavedBufferAttribute){let e=c/n;for(let t=0,i=r.count;t<i;t++)for(let i=0;i<n;i++){let n=r.getComponent(t,i);s.setComponent(t+e,i,n)}}else o.set(r.array,c);c+=r.count*n}return i!==void 0&&(s.gpuType=i),s}new Int32Array(new Float64Array(1).buffer);function r4(e,t){if(t===0)return console.warn(`THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles.`),e;if(t===2||t===1){let n=e.getIndex();if(n===null){let t=[],r=e.getAttribute(`position`);if(r!==void 0){for(let e=0;e<r.count;e++)t.push(e);e.setIndex(t),n=e.getIndex()}else return console.error(`THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible.`),e}let r=n.count-2,i=[];if(t===2)for(let e=1;e<=r;e++)i.push(n.getX(0)),i.push(n.getX(e)),i.push(n.getX(e+1));else for(let e=0;e<r;e++)e%2==0?(i.push(n.getX(e)),i.push(n.getX(e+1)),i.push(n.getX(e+2))):(i.push(n.getX(e+2)),i.push(n.getX(e+1)),i.push(n.getX(e)));return i.length/3!==r&&console.error(`THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles.`),e.setIndex(i),e.clearGroups(),e}return console.error(`THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:`,t),e}function i4(e){let t=new na,n=new sc(new ep(20,48,32),new fp({side:1,vertexShader:`varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,fragmentShader:`varying vec3 d;
        void main(){ float h = normalize(d).y;
          vec3 wall = mix(vec3(.060,.062,.067), vec3(.020,.021,.024), smoothstep(0.,.55,h));      // 어두운 벽: 도장에 조명 모양만 또렷이 맺힌다
          vec3 flr = mix(vec3(.125,.127,.132), vec3(.32,.322,.33), smoothstep(-.05,-.8,h));
          gl_FragColor = vec4(mix(flr, wall, smoothstep(-.02,.02,h)), 1.); }`}));t.add(n);let r=(e,n,r,i,a=.12)=>{let o=new sc(new wf(e,n),new fp({side:2,transparent:!0,uniforms:{i:{value:i},a:{value:e/n},e:{value:a}},vertexShader:`varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,fragmentShader:`varying vec2 u; uniform float i,a,e;
        void main(){ vec2 q = min(u,1.-u); float k = smoothstep(0.,e,q.x*a)*smoothstep(0.,e,q.y); gl_FragColor = vec4(vec3(i),k); }`}));o.position.set(...r),o.lookAt(0,.6,0),t.add(o)};r(3.4,12,[0,8,0],4.6,.1),r(22,1.5,[11,5.2,0],4.2,.12),r(22,1.5,[-11,5.2,0],4.2,.12),r(24,.5,[12,1.5,0],1.1,.3),r(24,.5,[-12,1.5,0],1.1,.3),r(8,1.5,[0,5,12],3.4,.12),r(8,1.5,[0,5,-12],3.4,.12),r(6,1.3,[0,1.8,-13],1.6,.3),r(6,1.1,[0,1.6,13],1.4,.3);let i=new C_(e),a=i.fromScene(t,.004,.1,100);return i.dispose(),a.texture}function a4(e){let t=new na;t.add(new sc(new ep(20,64,48),new fp({side:1,vertexShader:`varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,fragmentShader:`varying vec3 d; void main(){ vec3 n = normalize(d); float a = atan(n.y, n.x)*11.0;
      float k = smoothstep(-.12,.12,sin(a)); gl_FragColor = vec4(vec3(mix(.02,1.3,k)),1.); }`})));let n=new C_(e),r=n.fromScene(t,0,.1,100).texture;return n.dispose(),r}J.tonemapping_pars_fragment=J.tonemapping_pars_fragment.replace(`vec3 CustomToneMapping( vec3 color ) { return color; }`,`vec3 CustomToneMapping( vec3 color ) { vec3 c = ACESFilmicToneMapping(color); float l = dot(c, vec3(.2126, .7152, .0722));
  c = mix(vec3(l), c, .68); return c*.975*mix(vec3(.94, 1., 1.05), vec3(.985, 1., 1.01), smoothstep(0., .35, l)) + vec3(.0029, .0035, .0043); }`);for(let e of[`normal_pars_vertex`,`normal_pars_fragment`])J[e]=J[e].replaceAll(`varying vec3 vNormal`,`centroid varying vec3 vNormal`);function o4(e){let t=new na;t.add(new sc(new ep(20,96,64),new fp({side:1,vertexShader:`varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,fragmentShader:`varying vec3 d;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
      float fb(vec2 p){ return n2(p)*.5 + n2(p*2.1)*.25 + n2(p*4.3)*.15 + n2(p*9.1)*.1; }
      void main(){ vec3 n = normalize(d); float az = atan(n.x, n.z), el = asin(n.y);
        vec3 sky = mix(vec3(1.75,1.80,1.86), vec3(2.6,2.66,2.72), smoothstep(.05,.9,el)) * (.86 + .28*fb(vec2(az*1.6, el*3.)));
        float gap = smoothstep(.05,.42,abs(az)), top = .060 + gap*(.20 + .20*fb(vec2(az*5.,3.)) + .07*pow(abs(fract(az*13. + fb(vec2(az*9.,1.)))-.5)*2., 1.6));
        float leaf = fb(vec2(az*46., el*52.)); float tree = smoothstep(-.012,.012, top + (leaf-.5)*.05 - el);
        vec3 wood = mix(vec3(.022,.034,.018), vec3(.085,.105,.040), leaf) * mix(1.5,.75,gap); wood = mix(wood, vec3(.20,.13,.045), smoothstep(.12,.0,el)*fb(vec2(az*20.,7.))*.9); wood = mix(vec3(.62,.66,.68), wood, .45+.55*gap);
        vec3 c = mix(sky, wood, tree);
        if (el < 0.) { vec2 g = n.xz/max(-n.y,.004)*1.1; float road = smoothstep(2.9,2.5,abs(g.x)); float wet = pow(fb(g*vec2(.9,.10)+3.),1.5);
          vec3 r = mix(vec3(.060,.062,.066), vec3(1.15,1.18,1.22), wet*smoothstep(-.42,-.02,el)); vec3 gr = mix(vec3(.05,.06,.02), vec3(.19,.14,.055), fb(g*1.3)); c = mix(gr, r, road); c = mix(c, wood, smoothstep(-.035,-.002,el)); }
        gl_FragColor = vec4(c,1.); }`})));let n=new Sg(1024,{type:w,generateMipmaps:!0,minFilter:g});new eg(.1,100,n).update(e,t);let r=new C_(e),i=r.fromScene(t,.01,.1,100,{size:512}).texture;return r.dispose(),{env:i,background:n.texture}}var s4=.008,c4=48,l4=Math.PI*2,u4=[.13,.36,.61,.84],d4=(e,t)=>{let n=.055;for(let r of u4){let i=(e-r)*t/.003;i>-3&&i<3&&(n+=.55*Math.exp(-i*i))}return n},f4=12e3,p4=(e,t)=>(e.mid??0)-e.swing*Math.cos(t/e.period*l4),m4=(e,t)=>({x:e.px+e.len*Math.sin(t),y:e.py+e.len*Math.cos(t),s:Math.sin(t*e.lean),c:Math.cos(t*e.lean)}),h4=class{blades;inside;area;most;field;n=0;time=0;a=new Float32Array(f4);b=new Float32Array(f4);r=new Float32Array(f4);va=new Float32Array(f4);vb=new Float32Array(f4);age=new Float32Array(f4);seed=new Float32Array(f4);born=new Float64Array(f4);pin=new Float32Array(f4);gone=new Float32Array(f4);left=new Float64Array(f4).fill(-9);gate=null;struck=[];slope=0;bead;count={fell:0,merged:0,wiped:0,ran:0,left:0};a0;b0;na;nb;head;next=new Int32Array(f4);s;due=0;rate=1450;pace=1/120;blade;constructor(e,t,n,r=1450,i={a:.75,b:-.1,h:1.4},a=20261222){this.blades=e,this.inside=t,this.area=n,this.most=r,this.field=i,this.s=a,this.blade=e[0],this.bead=new Float32Array(c4*e.length),this.a0=-i.a-.05,this.b0=i.b-.05,this.na=Math.round((i.a+.05)*2/s4),this.nb=Math.ceil((i.h+.12)/s4),this.head=new Int32Array(this.na*this.nb)}rnd(){return this.s=this.s*48271%0x7fffffff,this.s/0x7fffffff}cell(e,t){let n=Math.min(Math.max(Math.floor((e-this.a0)/s4),0),this.na-1);return Math.min(Math.max(Math.floor((t-this.b0)/s4),0),this.nb-1)*this.na+n}index(){this.head.fill(-1);for(let e=0;e<this.n;e++){let t=this.cell(this.a[e],this.b[e]);this.next[e]=this.head[t],this.head[t]=e}}kill(e){this.r[e]=0}pack(){let e=0,t=[this.a,this.b,this.r,this.va,this.vb,this.age,this.seed,this.born,this.pin,this.gone,this.left];for(let n=0;n<this.n;n++)if(this.r[n]>11e-5){if(e!==n)for(let r of t)r[e]=r[n];e++}this.n=e}add(e,t,n,r=0){if(this.n>=12e3||!this.inside(e,t,n))return-1;let i=this.n++;this.a[i]=e,this.b[i]=t,this.r[i]=n,this.va[i]=this.vb[i]=0,this.age[i]=r,this.seed[i]=this.rnd(),this.born[i]=this.time,this.pin[i]=this.rnd(),this.gone[i]=0,this.left[i]=-9;let a=this.cell(e,t);return this.next[i]=this.head[a],this.head[a]=i,i}merge(e){let{a:t,b:n,r,a0:i,b0:a,na:o,nb:s}=this;for(let c=0;c<3;c++){let c=Math.floor((t[e]-i)/s4),l=Math.floor((n[e]-a)/s4),u=!1;for(let i=Math.max(l-1,0);i<=Math.min(l+1,s-1);i++)for(let a=Math.max(c-1,0);a<=Math.min(c+1,o-1);a++)for(let s=this.head[i*o+a];s>=0;s=this.next[s]){if(s===e||r[s]<=0)continue;let i=t[s]-t[e],a=n[s]-n[e],o=(r[e]+r[s])*.92;if(i*i+a*a>o*o)continue;let c=r[e]**3,l=r[s]**3,d=l/(c+l);t[e]+=i*d,n[e]+=a*d,this.va[e]+=(this.va[s]-this.va[e])*d,this.vb[e]+=(this.vb[s]-this.vb[e])*d,r[e]=Math.cbrt(c+l),d>.5&&(this.seed[e]=this.seed[s]),this.kill(s),this.count.merged++,u=!0}if(!u)return}}flow(e,t){let{a:n,b:r,r:i,va:a,vb:o}=this,s=.5*this.slope,c=(t*t/576-s)/(1-s),l=Math.sqrt(Math.abs(c)),u=c<0?-1:1,d=.002/Math.max(l,1/3);for(let s=0,c=this.n;s<c;s++){if(this.age[s]+=e,i[s]<=0)continue;i[s]-=(i[s]<6e-4?9e-5:5e-5)*e*t/24;let c=d*(.78+.55*this.pin[s]),l=i[s]/c,f=l>1?Math.min(.03+.13*(l*l-1),.42):0,p=Math.sqrt(a[s]*a[s]+o[s]*o[s]);if(!f&&p<.003){a[s]=o[s]=0;continue}let m=.3*n[s]/.6+.7*(this.pin[s]-.5),h=Math.hypot(m,1),g=Math.min(1,e*14);if(a[s]+=(f*m/h-a[s])*g,o[s]+=(f*u/h-o[s])*g,n[s]+=a[s]*e,r[s]+=o[s]*e,this.gone[s]+=p*e,!this.inside(n[s],r[s],i[s]*.4))this.kill(s),this.count.ran++;else{if(this.gone[s]>.0028+.0045*this.pin[s]){this.gone[s]=0,this.pin[s]=this.rnd();let e=22e-5+3e-4*this.rnd()**2,t=i[s]*1.25+e;i[s]=Math.cbrt(Math.max(i[s]**3-e**3,1e-13)),this.add(n[s]-a[s]/(p+1e-6)*t+(this.rnd()-.5)*i[s]*.5,r[s]-o[s]/(p+1e-6)*t,e,1)}this.merge(s)}}}dry(e){for(let t=0;t<this.n;t++)this.r[t]-=16e-5*e;this.pack()}fall(e){let t=this.field,n=2*t.a;for(this.due+=this.rate*this.area*e;this.due>0;){this.due+=Math.log(1-this.rnd());let e=-t.a+n*this.rnd(),r=t.b+t.h*this.rnd(),i=Math.min(46e-5-62e-5*Math.log(1-this.rnd()),.0033);for(let a=0;a<40&&!this.inside(e,r,i);a++)e=-t.a+n*this.rnd(),r=t.b+t.h*this.rnd();this.gate&&this.gate(e,r,(this.rnd()+this.rnd()+this.rnd())*2-3)<this.rnd()||this.land(e,r,i)}for(let e=0;e<this.struck.length;e+=3)this.land(this.struck[e],this.struck[e+1],this.struck[e+2]);this.struck.length=0}land(e,t,n){let r=this.add(e,t,n);if(!(r<0)){if(this.count.fell++,n>.0012)for(let e=0,t=2+Math.floor(3*this.rnd());e<t;e++){let e=this.rnd()*l4,t=n*(2+2.2*this.rnd());this.add(this.a[r]+t*Math.cos(e),this.b[r]+t*Math.sin(e),18e-5+16e-5*this.rnd())}this.merge(r)}}wipe(e,t){for(let n=0;n<this.blades.length;n++)this.sweep(this.blades[n],n*c4,e,t)}sweep(e,t,n,r){let i=m4(e,n),a=m4(e,r),{a:o,b:s,r:c,left:l}=this,u=e.lo+e.hi;for(let n=0;n<this.n;n++){let r=c[n];if(r<=0||this.time-l[n]<.12)continue;let d=o[n]-a.x,f=s[n]-a.y,p=d*a.c-f*a.s;if(p>.06||p<-.06)continue;let m=o[n]-i.x,h=s[n]-i.y,g=m*i.c-h*i.s;if(g*p>0&&Math.abs(g)>r&&Math.abs(p)>r)continue;let _=g*p<=0&&g!==p,v=_?g/(g-p):Math.abs(g)<Math.abs(p)?0:1,y=m*i.s+h*i.c,b=y+(d*a.s+f*a.c-y)*v,x=Math.max(-e.lo-b,b-e.hi,0),S=_?0:Math.min(Math.abs(g),Math.abs(p));if(x*x+S*S>r*r)continue;let C=(b+e.lo)/u;this.bead[t+Math.min(47,Math.max(0,Math.floor(C*c4)))]+=r**3,this.count.wiped++,this.rnd()<d4(C,u)?(c[n]=Math.min(r*.42,5e-4)*(.6+.5*this.rnd()),this.va[n]=this.vb[n]=0,this.age[n]=1,l[n]=this.time,this.count.left++):this.kill(n)}for(let e=47;e>=0;e--){let n=t+e,r=this.bead[n]*.02;this.bead[n]-=r,e<47&&(this.bead[n+1]+=r),this.bead[n]=Math.min(this.bead[n],42e-9)}}leave(e){for(let t=0;t<this.blades.length;t++)this.shed(this.blades[t],t*c4,e)}shed(e,t,n){let r=m4(e,(e.mid??0)+n*e.swing);for(let i=0;i<c4;i++){let a=this.bead[t+i]*.55;for(this.bead[t+i]=0;a>2e-11;){let t=Math.min(Math.cbrt(a)*(.55+.4*this.rnd()),.0026),o=(i+this.rnd())/c4*(e.lo+e.hi)-e.lo,s=n*(t*1.15+.004*this.rnd());a-=t**3*1.6;let c=this.add(r.x+o*r.s+s*r.c,r.y+o*r.c-s*r.s,t,.2);c>=0&&this.merge(c)}}}to(e,t=24,n=!0){for(e<this.time-1e-6?(this.n=0,this.bead.fill(0),this.time=Math.max(0,e-14)):e-this.time>30&&(this.time=e-14);this.time<e-1e-7;){let r=Math.min(this.pace,e-this.time),i=this.blade,a=Math.floor(this.time/i.period*2),o=p4(i,this.time);this.time+=r;let s=p4(i,this.time),c=Math.floor(this.time/i.period*2);if(this.index(),this.flow(r,t),this.fall(r),n&&c!==a){let e=c%2?1:-1,t=(i.mid??0)+e*i.swing;this.wipe(o,t),this.wipe(t,s),this.pack(),this.index(),this.leave(e)}else n&&this.wipe(o,s);this.pack()}}},g4=4096,_4=-34816,v4=30720,y4=1650,b4=e=>Math.floor((e+2048)/4096),x4=(e,t)=>(t&15)<<4|e&15,S4=()=>({wood:0,farm:0,rock:0,sand:0,snow:0,damp:1,dune:0,crust:0,ash:0,ice:0,bio:0}),C4=()=>({tx:0,tz:0,H:new Float32Array(65536),E:new Uint8Array(65536),mask:new Uint8Array(65536),relief:Array.from({length:9},(e,t)=>new Uint8Array((256>>t)**2*4)),tone:new Uint8Array(16384),stone:new Uint8Array(16384),kit:new Uint8Array(16384)}),w4=e=>{let t=Math.max(1,(e+.95)/5.6);return[t,1+(t-1)*.24]},T4=new K,E4=class{root=new bi;made=new Map;loose=new Set;inv=new K;constructor(){this.root.name=`frames`,this.root.matrixAutoUpdate=!1}group(e,t){let n=x4(e,t),r=this.made.get(n);return r||(this.made.set(n,r=new bi),r.name=`s_${e}_${t}`,this.home(r,e,t),this.root.add(r)),r}float(e,t,n){e.parent||this.root.add(e),this.loose.add(e),this.home(e,t,n)}leave(e,t){let n=x4(e,t),r=this.made.get(n);r&&!r.children.length&&(this.root.remove(r),this.made.delete(n))}sync(e){this.inv.copy(e).invert(),this.root.matrixWorld.copy(this.inv);for(let e of this.made.values())e.matrixWorld.multiplyMatrices(this.inv,e.matrix);for(let e of this.loose)e.matrixWorld.multiplyMatrices(this.inv,e.matrix)}at(e,t,n){return n.multiplyMatrices(this.inv,T4.makeTranslation(e*g4,0,t*g4))}home(e,t,n){e.matrixAutoUpdate=!1,e.matrix.makeTranslation(t*g4,0,n*g4),e.matrixWorld.multiplyMatrices(this.inv,e.matrix),e.userData.kx=t,e.userData.kz=n}},e3=(e,t,n)=>{let r=Math.imul(e,374761393)+Math.imul(t,668265263)+Math.imul(n,0x4bf19f61)|0;return(((r=Math.imul(r^r>>>13,0x4bf19f61))^r>>>16)>>>0)/0x80000000-1},t3=(e,t,n)=>{let r=(n-e)/(t-e);return(r=r<0?0:r>1?1:r)*r*(3-2*r)},n3=e=>Math.floor((e<0?0:e>1?1:e)*255+.5),r3=e=>e===40?21:e===41?31:e,i3=27,a3=7,o3=8,s3=9,c3=10,l3=11,u3=12,d3=13,f3=17,p3=20,m3=23,h3=26,g3=[[19,4,3,5],[11,12,-5,13],[5,24,7,25],[3,8,15,17],[85,4,3,5],[85,15,-8,17],[20,24,-7,25],[11,4,3,5],[45,12,5,13],[25,15,-8,17],[14,4,-3,5],[130,8,15,17],[70,21,-20,29]],_3=12,v3=Float64Array.from(g3,e=>e[1]),y3=Float64Array.from(g3,e=>e[2]),b3=Float64Array.from(g3,e=>1/(e[0]*e[3])),x3=(e,t,n)=>{let r=v3[e],i=y3[e],a=b3[e],o=(r*t+i*n)*a,s=(r*n-i*t)*a,c=Math.floor(o),l=Math.floor(s),u=o-c,d=s-l;return u=u*u*(3-2*u),d=d*d*(3-2*d),(e3(c,l,e)*(1-d)+e3(c,l+1,e)*d)*(1-u)+(e3(c+1,l,e)*(1-d)+e3(c+1,l+1,e)*d)*u},S3=class{a;b;s;p0;q0;w;T;constructor(e,t,n,r,i){let a=this.a=v3[e],o=this.b=y3[e],s=this.s=b3[e],c=this.p0=Math.floor((a*t+o*(o<0?i:n))*s)-1,l=this.q0=Math.floor((a*n-o*(o<0?t:r))*s)-1,u=this.w=Math.floor((a*r+o*(o<0?n:i))*s)-c+3,d=Math.floor((a*i-o*(o<0?r:t))*s)-l+3,f=this.T=new Float64Array(u*d);for(let t=0;t<d;t++)for(let n=0;n<u;n++)f[t*u+n]=e3(c+n,l+t,e)}at(e,t){let{a:n,b:r,s:i,w:a,T:o}=this,s=(n*e+r*t)*i,c=(n*t-r*e)*i,l=Math.floor(s),u=Math.floor(c),d=(u-this.q0)*a+l-this.p0,f=s-l,p=c-u;return f=f*f*(3-2*f),p=p*p*(3-2*p),(o[d]*(1-p)+o[d+a]*p)*(1-f)+(o[d+1]*(1-p)+o[d+a+1]*p)*f}row(e,t,n,r,i){let{a,b:o,s,w:c,T:l,p0:u,q0:d}=this,f=o*i,p=a*i;for(let i=0;i<t;i++){let t=n+i*r,m=(a*t+f)*s,h=(p-o*t)*s,g=Math.floor(m),_=Math.floor(h),v=(_-d)*c+g-u,y=m-g,b=h-_;y=y*y*(3-2*y),b=b*b*(3-2*b),e[i]=(l[v]*(1-b)+l[v+c]*b)*(1-y)+(l[v+1]*(1-b)+l[v+c+1]*b)*y}}},C3=new Float64Array(32);for(let e=0;e<8;e++){let t=e/8;C3[e*4]=((-.5*t+1)*t-.5)*t,C3[e*4+1]=(1.5*t-2.5)*t*t+1,C3[e*4+2]=((-1.5*t+2)*t+.5)*t,C3[e*4+3]=(.5*t-.5)*t*t}var w3=Float64Array.from([0,.25,.5,.75].flatMap(e=>[(1-e)*(1-e)*(1-e),(3*e-6)*e*e+4,((-3*e+3)*e+3)*e+1,e*e*e])),T3=(e,t,n)=>{let r=n>>2,i=(n&3)*4;if(r>=t-1)return e[t-1];let a=e[r],o=e[r+1],s=r?e[r-1]:2*a-o,c=r+2<t?e[r+2]:2*o-a;return(s*w3[i]+a*w3[i+1]+o*w3[i+2]+c*w3[i+3])/6};function E3(e){let t=(e.n-1)*4+1,n=()=>new Float32Array(t),r=new Float64Array(t),i=new Float64Array(t),a=n(),o=n(),s=n(),c=n(),l=n(),u=n(),d=n(),f=new Int8Array(t),p=new Int8Array(t),m=new Uint8Array(t),h=new Uint8Array(t),g=new Float64Array(t);for(let n=0;n<t;n++){r[n]=T3(e.x,e.n,n),i[n]=T3(e.z,e.n,n),a[n]=T3(e.y,e.n,n),s[n]=T3(e.bank,e.n,n),c[n]=T3(e.half,e.n,n);let t=e.side[n>>2],o=e.work[n>>2];f[n]=(t&15)-1,p[n]=(t>>4)-1,o>16?m[n]=o:h[n]=o}for(let e=1;e<t;e++){let t=r[e]-r[e-1],n=i[e]-i[e-1];g[e]=g[e-1]+Math.sqrt(t*t+n*n),o[e]=g[e]}for(let e=0;e<t;e++){let n=e?e-1:0,a=e<t-1?e+1:e,o=r[a]-r[n],s=i[a]-i[n],c=Math.sqrt(o*o+s*s);l[e]=o/c,u[e]=s/c}for(let e=1;e<t-1;e++)d[e]=(l[e+1]*u[e-1]-u[e+1]*l[e-1])/(g[e+1]-g[e-1]);let _=m.slice();for(let e=0;e<t;e++)if(_[e]&&_[e]!==20){for(let n of[-1,1])if(_[e+n]===0)for(let r=1;r<=5;r++){let i=e+n*r;i>=0&&i<t&&!_[i]&&(m[i]=_[e])}}return{id:e.id,name:e.name,kind:e.kind,n:t,length:g[t-1],start:e.start,end:e.end,x:r,y:a,z:i,s:o,bank:s,half:c,tx:l,tz:u,curv:d,left:f,right:p,tunnel:m,bridge:h}}var e6={grass:[.058,.058,.026],farm:[.055,.069,.025],wood:[.03,.04,.017],rock:[.056,.055,.048],sand:[.124,.101,.071],crust:[.18,.178,.17],ash:[.055,.053,.051],ice:[.26,.32,.38]},t6=261,n6=new Uint8Array,r6=128,i6=40,a6=109,o6=40,s6=96,c6=9,l6=3.2,u6=.22,d6=7,f6=[0,0,1,1e9,-1e9,99,1e9],p6=(e,t)=>(t&15)<<4|e&15,m6=(e,t,n)=>{let r=e/n,i=Math.floor(r);return t*((i+t3(.3,.75,r-i))*n-e)},h6=(e,t,n)=>{let r=e+n,i=r/7,a=Math.floor(i),o=a*.618034,s=a*.754878+.3;return o-=Math.floor(o),s-=Math.floor(s),t*(.08+1.2*o*o)*((a+t3(.08+.42*s,.42+.5*s,i-a))*7-r)},g6=(e,t)=>{let n=e.length;for(let r=0;r<2;r++){let r=new Float64Array(n);for(let i=0;i<n;i++){let a=0;for(let r=i-t;r<=i+t;r++)a+=e[r<0?0:r>n-1?n-1:r];r[i]=a/(2*t+1)}e=r}return e};function _6(e,t,n,r,i,a,o,s,c,l,u,d){let f=t<0?1+2*t:1-2*t,p=e+a*(t*(1-l)+f*l)+o*n+s*r+c*i;return u>0&&(p+=h6(p,u,t*2.4+n*.8)),d>0&&(p+=m6(p,d,1.8)),e>.6?p<.25&&(p=.25):e<-.6&&p>-.25&&(p=-.25),p}var v6=0,y6=0,b6=0,x6=0,S6=0,C6=0;function w6(e,t,n,r){let i=r*c6,a=r;((t-e[i])*e[i+3]+(n-e[i+2])*e[i+4]<0&&!(e[i+7]&8)||e[i+7]&4)&&a--;let o=a*c6,s=o+c6,c=e[s]-e[o],l=e[s+2]-e[o+2],u=c*c+l*l,d=((t-e[o])*c+(n-e[o+2])*l)/u;d=d<0?0:d>1?1:d;let f=t-e[o]-c*d,p=n-e[o+2]-l*d,m=e[o+6]+(e[s+6]-e[o+6])*d,h=(f*l-p*c)/Math.sqrt(u),g=m+1.5;h=h<-g?-g:h>g?g:h;let _=e[o+5]+(e[s+5]-e[o+5])*d,v=h<0?-h:h;v>m&&(v=m);let y=(_<0?-_:_)*14;v6=Math.sqrt(f*f+p*p),y6=e[o+1]+(e[s+1]-e[o+1])*d-h*_*(1+_*_/3),b6=m,x6=e[i+7]&3,S6=e[i+7]&16?.0045*v*v:.011*v*(1-(y<1?y:1)),C6=e[o+8]+(e[s+8]-e[o+8])*d}function T6(e,t,n,r,i,a,o){w6(r,i,a,o);let s=v6>b6?v6-b6:0,c=y6;if(x6===0){c-=S6+u6;let r=c-n;r=(r<0?-r:r)*1.3;let i=(1-t3(l6,l6+(r<7?7:r>22?22:r),s))*C6,a=i/(s*s+.2);e[t]+=a*c,e[t+1]+=a,e[t+2]*=1-i,v6-b6<e[t+5]&&(e[t+5]=v6-b6);let o=s>l6?s-l6:0,l=c+o*(1+.02*o*o);l<e[t+6]&&(e[t+6]=l)}else if(x6===1){let n=c-1.7+(s>3?(s-3)*1.2:0);n<e[t+3]&&(e[t+3]=n)}else if(v6<26){let n=c+9.6+(b6>8.6?(b6-8.6)*.33:0)-(v6>13?(v6-13)*.8:0);n>e[t+4]&&(e[t+4]=n)}}function E6(e,t,n){return e[t+1]>0&&(n=n*e[t+2]+e[t]/e[t+1]*(1-e[t+2])),n>e[t+3]&&(n=e[t+3]),n<e[t+4]&&(n=e[t+4]),n>e[t+6]&&(n=e[t+6]),n}var eb=e=>Math.floor((e<-8?-8:e>55?55:e)*4+32+.5);function tb(e,t,n,r){if(t<r+8){let i=n-1-.04*r,a=i+(e-i)*t3(.55*r,r+8,t);a<e&&(e=a)}if(t>r+1&&t<r+20&&n>.1){let i=n+.5*t3(r+1,r+3,t);e<i&&(e+=(i-e)*t3(.1,.6,n))}return e}function nb(e,t,n,r,i){if(t){let t=.25+.16*n,i=r-(t<13?t:13);return i<e?i:e}if(n<30&&i>1){let t=r+.25+.03*n;if(t>e)return t}return e}var rb=(e=67600)=>({H:new Float64Array(e),F:new Float32Array(e),E:new Uint8Array(e),D:new Float64Array(e),I:new Int32Array(e),A:new Float64Array(e*d6)}),ib=class{tab;secs=new Map;roads;rimH;isl;wx;wz;wl;wh;wb;prev;next;pool=new Map;body=[];ring=1;r=null;P=new Float64Array(d6);K=new Float64Array(28);hit=new Int32Array(64);hid=new Int32Array(64);hd=new Float64Array(64);top=null;constructor(e,t,n,r,i){if(this.tab=new Float64Array(256*i3),e.forEach((e,t)=>{let n=[0,0,0],r=0;for(let t of e.flora.trees){r+=t.share;for(let e=0;e<3;e++)n[e]+=t.share*t.tint[e]}this.tab.set([...e.a,e.rd,e.t7,e.t2,e.wood,e.farm,e.rock,e.sand,e.snow,e.damp,...e.kit,...e.ground,...e.stone,...n.map(e=>r>0?e/r:1),+(e.id===18||e.id===38)],t*i3)}),e[31]&&(this.tab.copyWithin(1107,837,864),this.tab[1114]=0),e[21]){let e=1080;this.tab.copyWithin(e,567,594),this.tab.fill(0,e,1091),this.tab.fill(0,1093,1096),this.tab[1091]=.04,this.tab[1096]=1}this.roads=t.filter(e=>e.id>=12).sort((e,t)=>e.id-t.id),this.rimH=Float64Array.from(r,e=>Math.fround(-48+768/65535*e));let a=n.reduce((e,t)=>e+t.x.length,0),o=()=>new Float64Array(a);this.wx=o(),this.wz=o(),this.wl=o(),this.wh=o(),this.wb=new Int32Array(a),this.prev=new Int32Array(a),this.next=new Int32Array(a);let s=0;for(let e of n){let t=s,n=e.x.length,r=this.body.length,i={lake:e.lake,a:t,b:t+n,reach:0,x0:1e9,x1:-1e9,z0:1e9,z1:-1e9},a=0;for(let o=0;o<n;o++,s++){let c=this.wx[s]=e.x[o],l=this.wz[s]=e.z[o];this.wl[s]=e.lake?e.level[0]:e.level[o],this.wh[s]=e.half[o],e.half[o]>a&&(a=e.half[o]),this.wb[s]=r,this.prev[s]=o?s-1:e.lake?t+n-1:-1,this.next[s]=o<n-1?s+1:e.lake?t:-1,c<i.x0&&(i.x0=c),c>i.x1&&(i.x1=c),l<i.z0&&(i.z0=l),l>i.z1&&(i.z1=l);let u=Math.floor(l/64)*4096+Math.floor(c/64),d=this.pool.get(u);d?d.push(s):this.pool.set(u,[s])}i.reach=e.lake?s6:a+32,this.ring=Math.max(this.ring,Math.ceil(i.reach/64)),this.body.push(i)}if(this.isl=i,i){let e=this.blank(0,0),t=i.H;e.isl=!0;for(let n=0;n<8;n++)for(let r=0;r<8;r++){let i=9;for(let e=n*256;e<=n*256+256;e+=2)for(let n=r*256;n<=r*256+256;n+=2)t[e*2049+n]<i&&(i=t[e*2049+n]);i<-.05&&(e.sea[n]|=1<<r)}this.gather(e),this.secs.set(0,e)}}blank(e,t){return{id:p6(e,t),kx:e,kz:t,i0:e*2048-1024,j0:t*2048-1024,isl:!1,B:new Int16Array,ga:n6,gb:n6,gt:n6,sea:new Uint8Array(8),rim:null,lip:null,n:0,R:new Float64Array,rid:new Uint16Array,at:new Int32Array(11882),list:new Int32Array}}add(e){if(e.kx===0&&e.kz===0)throw Error(`섬 자리에는 판을 싣지 않는다`);let t=this.blank(e.kx,e.kz),n=t.B=new Int16Array(t6*t6),r=e.base;t.ga=e.ga,t.gb=e.gb,t.gt=e.gt,t.sea=e.sea;let i=(e,t,n)=>{let r=3*e-3*t+n;return r<-32768?-32768:r>32767?32767:r};for(let e=0;e<260;e++){let t=(e+1)*t6,a=e*260;for(let e=0;e<260;e++)n[t+e+1]=r[a+e];n[t]=i(r[a],r[a+1],r[a+2])}for(let e=0;e<t6;e++)n[e]=i(n[t6+e],n[2*t6+e],n[3*t6+e]);if(e.kx*e.kx+e.kz*e.kz===1&&this.fan(t),e.kx>=-1&&e.kx<=1&&e.kz>=-1&&e.kz<=1){let n=this.rimH,r=e.kx?+(e.kx>0):e.kz>0?3:2,i=e.kx&&e.kz?1:2049,a=e.kx<0?2048:0,o=e.kz<0?2048:0,s=new Float64Array(i);for(let c=0;c<i;c++)s[c]=n[r*2049+(i===1?e.kz>0?2048:0:c)]-this.raw(t,e.kx?a:c,e.kz?o:c);t.rim=s,i>1&&this.isl&&(t.lip=this.lips(t))}this.gather(t),this.secs.set(t.id,t)}drop(e){e!==0&&this.secs.delete(e)}has(e,t){return e>=-8&&e<8&&t>=-8&&t<8&&this.secs.has(p6(e,t))}sec(e,t){return e>=-8&&e<8&&t>=-8&&t<8?this.secs.get(p6(e,t))??null:null}owner(e,t){return this.sec(e+1024>>11,t+1024>>11)}seaAt(e,t){let n=this.sec(e+4>>3,t+4>>3);return!!n&&(n.sea[t+4&7]>>(e+4&7)&1)==1}gather(e){let t=e.i0*2-96,n=t+4288,r=e.j0*2-96,i=r+4288,a=[],o=[];for(let e of this.roads){let{x:s,z:c,n:l}=e,u=(l-1)*4,d=(e,t)=>t===-2&&s[e]>=-2048&&s[e]<=2048&&c[e]>=-2048&&c[e]<=2048,f=d(0,e.start),p=d(l-1,e.end),m=0;for(;m<l;){for(;m<l&&!(s[m]>=t&&s[m]<=n&&c[m]>=r&&c[m]<=i);)m++;if(m>=l)break;let d=m;for(;d+1<l&&s[d+1]>=t&&s[d+1]<=n&&c[d+1]>=r&&c[d+1]<=i;)d++;let h=Math.max(m-1,0)*4,g=Math.min(d+1,l-1)*4,_=T3(s,l,h?h-1:0),v=T3(c,l,h?h-1:0),y=T3(s,l,h),b=T3(c,l,h);for(let t=h;t<=g;t++){let n=t<u?t+1:t,r=T3(s,l,n),i=T3(c,l,n),d=r-_,m=i-v,h=Math.sqrt(d*d+m*m),g=e.work[t>>2];a.push(y,T3(e.y,l,t),b,d/h,m/h,T3(e.bank,l,t),T3(e.half,l,t),(g>0&&g<17?1:g>16&&g!==20?2:0)+(t===u?4:0)+(t===0?8:0)+(e.kind===`gravel`?16:0),(f?t3(0,4,t):1)*(p?t3(0,4,u-t):1)),o.push(e.id),_=y,v=b,y=r,b=i}m=d+1}}e.n=o.length,e.R=Float64Array.from(a),e.rid=Uint16Array.from(o);let s=new Int32Array(e.n),c=e.at,l=e.i0*2-r6,u=e.j0*2-r6;for(let t=0;t<e.n;t++){let n=Math.floor((e.R[t*c6]-l)/i6),r=Math.floor((e.R[t*c6+2]-u)/i6);s[t]=n<0||r<0||n>=a6||r>=a6?-1:r*a6+n,s[t]>=0&&c[s[t]+1]++}for(let e=0;e<11881;e++)c[e+1]+=c[e];e.list=new Int32Array(c[11881]);let d=c.slice();for(let t=0;t<e.n;t++)s[t]>=0&&(e.list[d[s[t]]++]=t)}pair(e,t,n,r){let i=n*130+t,a=e.gt[i]/255;return this.tab[e.ga[i]*i3+r]*(1-a)+this.tab[e.gb[i]*i3+r]*a}knot(e,t,n,r,i,a=!1){let o=e.B,s=(n+2)*t6+t+2,c=t<0?0:t>>1,l=n<0?0:n>>1,u=t<0?0:(t&1)/2,d=n<0?0:(n&1)/2,f=(o[s+1]*.05-o[s-1]*.05)/32,p=(o[s+t6]*.05-o[s-t6]*.05)/32,m=Math.sqrt(f*f+p*p),h=1/(1+1.5*(f*f+p*p));for(let t=0;t<7;t++){let n=(this.pair(e,c,l,t)*(1-u)+this.pair(e,c+1,l,t)*u)*(1-d)+(this.pair(e,c,l+1,t)*(1-u)+this.pair(e,c+1,l+1,t)*u)*d;r[i+t]=t<4?n*h:n}r[i+5]*=a?1-t3(.2,.5,m):1-t3(.45,1.05,m),r[i+6]*=a?1-t3(.05,.15,m):1-t3(.4,.8,m)}base(e,t,n){let r=e.B,i=t>>3,a=(t&7)*4,o=(n&7)*4,s=((n>>3)+1)*t6+i+1,c=e=>r[e]*.05*C3[o]+r[e+t6]*.05*C3[o+1]+r[e+2*t6]*.05*C3[o+2]+r[e+3*t6]*.05*C3[o+3];return c(s)*C3[a]+c(s+1)*C3[a+1]+c(s+2)*C3[a+2]+c(s+3)*C3[a+3]}raw(e,t,n){let r=this.K,i=t>>3,a=n>>3,o=(t&7)/8,s=(n&7)/8;this.knot(e,i,a,r,0),this.knot(e,i+1,a,r,7),this.knot(e,i,a+1,r,14),this.knot(e,i+1,a+1,r,21);let c=e=>(r[e]*(1-s)+r[14+e]*s)*(1-o)+(r[7+e]*(1-s)+r[21+e]*s)*o,l=e.i0+t,u=e.j0+n;return _6(this.base(e,t,n),x3(0,l,u),x3(1,l,u),x3(2,l,u),x3(3,l,u),c(0),c(1),c(2),c(3),c(4),c(5),c(6))}fan(e){let{B:t,kx:n,kz:r}=e,i=((r<0?256:0)+2)*t6+(n<0?256:0)+2,a=n?t6:1,o=n||r*t6,s=e=>{let n=new Float64Array(257);for(let r=0;r<257;r++)n[r]=t[i+o*e+a*r];return n},c=(e,t)=>{let n=0;for(let r=6;r<251;r++)n+=e[r]*t[r];return n},l=e=>{let t=[],n=e;for(let r=1;r<9;r*=2){let i=g6(e,r),a=new Float64Array(257);for(let e=0;e<257;e++)a[e]=n[e]-i[e];t.push(a),n=i}return t},u=l(s(0));for(let e=1;e<=32;e++){let n=s(e),r=l(n),d=new Float64Array(257);for(let t=0;t<4;t++){let n=u[t],i=c(n,n),a=i>0?1-t3(0,32<<t,e*16)-c(r[t],n)/i:0;if(a<0)for(let e=0;e<257;e++)d[e]+=n[e]*a}let f=1-t3(384,528,e*16);for(let r=3;r<254;r++){let s=Math.floor(n[r]+d[r]*t3(2,6,r<128?r:256-r)*f+.5);t[i+o*e+a*r]=s<-32768?-32768:s>32767?32767:s}}}lips(e){let t=this.isl.H,n=2049,r=new Float64Array(n),i=new Float64Array(n),a=new Float64Array(n*12),{kx:o,kz:s}=e,c=(r,i)=>{let a=o?o>0?2048:0:r,c=o?r:s>0?2048:0;return 2*t[c*n+a]-t[(c-s*i)*n+a-o*i]-this.raw(e,o?o>0?i:2048-i:r,s?s>0?i:2048-i:r)};for(let e=0;e<n;e++){let t=c(e,1);r[e]=c(e,2),i[e]=(r[e]-t)/2}for(let e=0;e<2;e++){let t=e?i:r;for(let r=0;r<6;r++){let i=r<5?g6(t,1<<r):null;for(let o=0,s=r*2+e;o<n;o++,s+=12)a[s]=i?t[o]-i[o]:t[o];i&&(t=i)}}return a}shore(e,t,n,r){let i=e.i0+t,a=e.j0+n,o=i<-1024?-1024:i>1024?1024:i,s=a<-1024?-1024:a>1024?1024:a,c=(i-o)*2,l=(a-s)*2,u=Math.sqrt(c*c+l*l);if(u>=100)return r;let d=e.kx?s+1024:o+1024,f=this.isl,p=e.lip;if(u===0){if(e.kx?o===e.kx*1024:s===e.kz*1024)return this.rimH[(e.kx?+(e.kx>0):e.kz>0?3:2)*2049+d];if(f)return f.H[(s+1024)*2049+o+1024]}let m=e.rim,h=m[m.length===1?0:d]*(1-t3(0,64,u)),g=p?t3(0,16,d<1024?d:2048-d):0;if(!p||!f||g===0)return r+h;if(u<=4){let e=2*f.H[(s+1024)*2049+o+1024]-f.H[(2*s-a+1024)*2049+2*o-i+1024];return g===1?e:(r+h)*(1-g)+e*g}let _=0;for(let e=0,t=d*12;e<6;e++,t+=2){let n=e<5?4<<e:96,r=(u-4)/n;r<1&&(_+=p[t]*(1-r*r*(3-2*r))+p[t+1]*n*r*(1-r)*(1-r))}return r+h*(1-g)+_*g}old(e,t){let n=this.isl.H,r=e<0?0:e>2048?2048:e,i=t<0?0:t>2048?2048:t,a=n[i*2049+r];return r===e&&i===t?a:2*a-n[(2*i-t)*2049+2*r-e]}wd=0;wL=0;wW=0;reach(e,t,n){let r=this.wx,i=this.wz,a=1e300;for(let o=0;o<2;o++){let s=o?e:this.prev[e],c=o?this.next[e]:e;if(s<0||c<0)continue;let l=r[c]-r[s],u=i[c]-i[s],d=l*l+u*u,f=d>0?((t-r[s])*l+(n-i[s])*u)/d:0;f=f<0?0:f>1?1:f;let p=t-r[s]-l*f,m=n-i[s]-u*f,h=p*p+m*m;h<a&&(a=h,this.wL=this.wl[s]+(this.wl[c]-this.wl[s])*f,this.wW=this.wh[s]+(this.wh[c]-this.wh[s])*f)}this.wd=Math.sqrt(a)}pools(e,t){let{hit:n,hid:r,hd:i}=this,a=Math.floor(e/64),o=Math.floor(t/64),s=this.ring,c=0;for(let l=o-s;l<=o+s;l++)for(let o=a-s;o<=a+s;o++){let a=this.pool.get(l*4096+o);if(a)for(let o of a){let a=this.wb[o],s=this.wx[o]-e,l=this.wz[o]-t,u=s*s+l*l,d=this.body[a].reach;if(u>=d*d)continue;let f=0;for(;f<c&&r[f]!==a;)f++;f===c?(r[f]=a,n[f]=o,i[f]=u,c++):(u<i[f]||u===i[f]&&o<n[f])&&(i[f]=u,n[f]=o)}}for(let e=1;e<c;e++)for(let t=e;t>0&&r[t]<r[t-1];t--){let e=r[t],a=n[t],o=i[t];r[t]=r[t-1],n[t]=n[t-1],i[t]=i[t-1],r[t-1]=e,n[t-1]=a,i[t-1]=o}return c}inside(e,t,n){if(t<e.x0||t>e.x1||n<e.z0||n>e.z1)return!1;let r=this.wx,i=this.wz,a=!1;for(let o=e.a,s=e.b-1;o<e.b;s=o++)i[o]>n!=i[s]>n&&t<(r[s]-r[o])*(n-i[o])/(i[s]-i[o])+r[o]&&(a=!a);return a}wet(e,t,n){let r=this.pools(t,n),{hit:i,hid:a}=this,o=1e9,s=0,c=0,l=0;for(let e=0;e<r;e++)this.body[a[e]].lake||(this.reach(i[e],t,n),this.wd-this.wW<o&&(o=this.wd-this.wW,s=this.wd,c=this.wL,l=this.wW));o<1e9&&(e=tb(e,s,c,l));for(let s=0;s<this.body.length;s++){let c=this.body[s];if(!c.lake||t<c.x0-30||t>c.x1+30||n<c.z0-30||n>c.z1+30)continue;let l=-1;for(let e=0;e<r;e++)a[e]===s&&(l=i[e]);let u=1e9;l>=0&&(this.reach(l,t,n),u=this.wd),e=nb(e,this.inside(c,t,n),u,this.wl[c.a],o)}return e}waterAt(e,t){let n=this.seaAt(Math.floor(e/512),Math.floor(t/512))?0:-1/0,r=this.pools(e,t),{hit:i,hid:a}=this,o=1e9,s=0;for(let n=0;n<r;n++)this.body[a[n]].lake||(this.reach(i[n],e,t),this.wd-this.wW<o&&(o=this.wd-this.wW,s=this.wL));o<1.5&&s>n&&(n=s);for(let r of this.body)r.lake&&this.wl[r.a]>n&&this.inside(r,e,t)&&(n=this.wl[r.a]);return n}pe=99;pave(e,t,n,r){if(this.pe=99,!e.n)return r;let{R:i,rid:a,at:o,list:s}=e,{hit:c,hid:l,hd:u,P:d}=this,f=Math.floor((t-(e.i0*2-r6))/i6),p=Math.floor((n-(e.j0*2-r6))/i6),m=0;for(let e=p-1;e<=p+1;e++)for(let r=f-1;r<=f+1;r++){let d=e*a6+r;for(let e=o[d];e<o[d+1];e++){let r=s[e],o=i[r*c6]-t,d=i[r*c6+2]-n,f=o*o+d*d;if(f>=1600)continue;let p=a[r],h=0;for(;h<m&&l[h]!==p;)h++;h===m?(l[h]=p,c[h]=r,u[h]=f,m++):(f<u[h]||f===u[h]&&r<c[h])&&(u[h]=f,c[h]=r)}}if(!m)return r;for(let e=1;e<m;e++)for(let t=e;t>0&&l[t]<l[t-1];t--){let e=l[t],n=c[t];l[t]=l[t-1],c[t]=c[t-1],l[t-1]=e,c[t-1]=n}d.set(f6);for(let e=0;e<m;e++)T6(d,0,r,i,t,n,c[e]);return this.pe=d[5],E6(d,0,r)}spot(e,t,n){let r=(e.i0+t)*2,i=(e.j0+n)*2,a;return e.isl?a=this.old(t,n):(a=this.raw(e,t,n),e.rim&&(a=this.shore(e,t,n,a)),a=this.wet(a,r,i)),Math.fround(this.pave(e,r,i,a))}landAt(e,t){let n=this.owner(e,t);return n?this.spot(n,e-n.i0,t-n.j0):NaN}edgeAt(e,t){let n=this.owner(e,t);if(!n)return NaN;let r=e-n.i0,i=t-n.j0;this.pave(n,e*2,t*2,0);let a=eb(this.pe);return((n.isl?Math.min(a,this.isl.E[i*2049+r]):a)-32)/4}mw=new Float64Array(9);mr=new Int32Array(9);mn=0;g4=new Float64Array(4);n40=0;n90=0;n260=0;spots(e,t){let n=e+_3*x3(4,e,t),r=t+_3*x3(5,e,t);this.n40=(x3(6,n,r)+.5*x3(7,n,r))/1.118,this.n90=(x3(8,n,r)+.6*x3(9,n,r)+.35*x3(10,n,r))/1.218,this.n260=(x3(11,n,r)+.5*x3(12,n,r))/1.118}fast(e,t,n){let r=t+_3*e[0].at(t,n),i=n+_3*e[1].at(t,n);this.n40=(e[2].at(r,i)+.5*e[3].at(r,i))/1.118,this.n90=(e[4].at(r,i)+.6*e[5].at(r,i)+.35*e[6].at(r,i))/1.218,this.n260=(e[7].at(r,i)+.5*e[8].at(r,i))/1.118}mo=0;away(e,t,n){if(!e.rim)return 1e9;let r=e.i0+t,i=e.j0+n,a=r<-1024?-1024:r>1024?1024:r,o=i<-1024?-1024:i>1024?1024:i,s=(r-a)*2,c=(i-o)*2,l=Math.sqrt(s*s+c*c);return l<160&&(this.mo=((2*o-i+1024>>1)*1025+(2*a-r+1024>>1))*4),l}blend(e,t,n){let r=t>>4,i=n>>4,a=(t&15)/16,o=(n&15)/16,{ga:s,gb:c,gt:l}=e,{mw:u,mr:d}=this,f=0;for(let e=0;e<4;e++){let t=(i+(e>>1))*130+r+(e&1),n=(e&1?a:1-a)*(e>>1?o:1-o),p=l[t]/255;d[f]=s[t]*i3,u[f++]=n*(1-p),d[f]=c[t]*i3,u[f++]=n*p}let p=d[0],m=!0;for(let e=0;e<8&&m;e++)d[e]!==p&&u[e]>0&&(m=!1);m&&(u[0]=1,f=1);let h=this.away(e,t,n);if(h<160){let e=t3(4,160,h);for(let t=0;t<f;t++)u[t]*=e;d[f]=0,u[f++]=1-e}this.mn=f}par(e){let{mw:t,mr:n,tab:r}=this,i=0;for(let a=0;a<this.mn;a++)i+=t[a]*r[n[a]+e];return i}kinds(e,t,n,r,i,a){let{n40:o,n90:s,n260:c}=this,l=this.par(a3),u=this.par(s3),d=this.par(c3),f=t3(.7,1.05,i+.15*o),p=0;if(u>0){let e=t3(1-u,1.25-u,.5+.5*s);e>f&&(f=e)}if(d>0&&(p=t3(-.3,.3,s+2.6*d-1.3)),a&&r<3.4){let a=this.base(e,t,n);if(a>-6&&a<6){let e=(1-t3(1.6,3.4,r))*(1-t3(.25,.5,i))*(1-.94*this.par(h3));e>p&&(p=e)}}let m=t3(.35,.65,this.par(o3)+.25*s),h=t3(.28,.62,1.1*l-.1+.3*c+.18*s)*t3(0,.06,l)*t3(-.6,.6,r)*(1-f)*(1-p)*(1-.9*m),g=this.g4;g[0]=h,g[1]=m,g[2]=f,g[3]=p;let _=this.away(e,t,n);if(_<160&&this.isl){let e=this.isl.mask,t=_/160,n=t3(.42,.58,t+3.6*s*t*(1-t));for(let t=0;t<4;t++)g[t]=e[this.mo+t]/255*(1-n)+g[t]*n}}cold(e){let t=this.par(l3)+t3(1050,1350,e);return t<1?t:1}coverAt(e,t,n){let r=this.owner(Math.floor(e/2),Math.floor(t/2));if(!r)return n.wood=n.farm=n.rock=n.sand=n.snow=n.damp=n.dune=n.crust=n.ash=n.ice=0,n.bio=-1,n;let i=Math.floor(e/4+.5)*2,a=Math.floor(t/4+.5)*2,o=this.owner(i,a)??r;if(i-=o.i0,a-=o.j0,o.isl){let e=this.isl.mask,t=((a>>1)*1025+(i>>1))*4;n.wood=e[t]/255,n.farm=e[t+1]/255,n.rock=e[t+2]/255,n.sand=e[t+3]/255}else{let e=this.spot(o,i,a),t=(this.spot(o,i+2,a)-this.spot(o,i-2,a))/8,r=(this.spot(o,i,a+2)-this.spot(o,i,a-2))/8,s=o.i0+i,c=o.j0+a,l=this.g4;this.blend(o,i,a),this.spots(s,c),this.kinds(o,i,a,e,Math.sqrt(t*t+r*r),this.seaIn(o,i,a)),n.wood=n3(l[0])/255,n.farm=n3(l[1])/255,n.rock=n3(l[2])/255,n.sand=n3(l[3])/255}if(i=Math.floor(e/8+.5)*4,a=Math.floor(t/8+.5)*4,o=this.owner(i,a)??r,i-=o.i0,a-=o.j0,o.isl)return n.snow=n.dune=n.crust=n.ash=n.ice=n.bio=0,n.damp=1,n;this.blend(o,i,a),n.snow=n3(this.cold(this.spot(o,i,a)))/255,n.damp=n3(this.par(u3))/255,n.dune=n3(this.par(d3))/255,n.crust=n3(this.par(14))/255,n.ash=n3(this.par(15))/255,n.ice=n3(this.par(16))/255;let s=Math.min(a+8>>4,129)*130+Math.min(i+8>>4,129);return n.bio=o.gt[s]<128?o.ga[s]:o.gb[s],n}seaIn(e,t,n){return(e.sea[Math.min(n>>8,7)]>>Math.min(t>>8,7)&1)==1}grid(e,t,n,r,i,a){let o=this.r??=rb(),{H:s,F:c,E:l,D:u,I:d,A:f}=o,p=r*i,m=a*2,h=(e.i0+t)*2,g=(e.j0+n)*2,_=h+(r-1)*m,v=g+(i-1)*m;if(e.isl)for(let e=0,o=0;e<i;e++)for(let i=0;i<r;i++,o++)s[o]=this.old(t+i*a,n+e*a);else{let o=t>>3,c=n>>3,l=(t+(r-1)*a>>3)-o+1,p=(n+(i-1)*a>>3)-c+1,y=new Float64Array(l+3),b=new Float64Array((l+1)*(p+1)*7),x=new Float64Array((l+1)*7),S=e.B;for(let t=0;t<=p;t++)for(let n=0;n<=l;n++)this.knot(e,o+n,c+t,b,(t*(l+1)+n)*7,a>1);let C=e.i0+t,w=[0,1,2,3].map(t=>new S3(t,C,e.j0+n,C+(r-1)*a,e.j0+n+(i-1)*a)),[T,E,D,O]=w.map(()=>new Float64Array(r));for(let u=0;u<i;u++){let i=n+u*a,d=e.j0+i,f=i>>3,p=(i&7)*4,m=(i&7)/8;for(let e=0;e<l+3;e++){let t=(f+1)*t6+o+e+1;y[e]=S[t]*.05*C3[p]+S[t+t6]*.05*C3[p+1]+S[t+2*t6]*.05*C3[p+2]+S[t+3*t6]*.05*C3[p+3]}let h=(f-c)*(l+1)*7,g=h+(l+1)*7;for(let e=0;e<(l+1)*7;e++)x[e]=b[h+e]*(1-m)+b[g+e]*m;w[0].row(T,r,C,a,d),w[1].row(E,r,C,a,d),w[2].row(D,r,C,a,d),w[3].row(O,r,C,a,d);for(let e=0,n=u*r;e<r;e++,n++){let r=t+e*a,i=(r>>3)-o,c=(r&7)*4,l=(r&7)/8,u=1-l,d=i*7,f=d+7;s[n]=_6(y[i]*C3[c]+y[i+1]*C3[c+1]+y[i+2]*C3[c+2]+y[i+3]*C3[c+3],T[e],E[e],D[e],O[e],x[d]*u+x[f]*l,x[d+1]*u+x[f+1]*l,x[d+2]*u+x[f+2]*l,x[d+3]*u+x[f+3]*l,x[d+4]*u+x[f+4]*l,x[d+5]*u+x[f+5]*l,x[d+6]*u+x[f+6]*l)}if(e.rim)for(let n=0,o=u*r;n<r;n++,o++)s[o]=this.shore(e,t+n*a,i,s[o])}this.flood(s,u,d,f,h,g,_,v,r,i,m)}l.fill(252,0,p);let y=e.R,b=e.rid,x=[];for(let t=0,n=0;t<e.n;t++,n+=c6)y[n]>=h-o6&&y[n]<=_+o6&&y[n+2]>=g-o6&&y[n+2]<=v+o6&&x.push(t);if(x.length){for(let e=0;e<p;e++)f.set(f6,e*d6);let e=0;for(;e<x.length;){let t=e,n=b[x[e]];for(;t<x.length&&b[x[t]]===n;)t++;u.fill(1600,0,p),d.fill(-1,0,p);let a=r,o=-1,c=i,l=-1;for(let n=e;n<t;n++){let e=x[n],t=y[e*c6],s=y[e*c6+2],f=Math.max(0,Math.ceil((t-o6-h)/m)),p=Math.min(r-1,Math.floor((t+o6-h)/m)),_=Math.max(0,Math.ceil((s-o6-g)/m)),v=Math.min(i-1,Math.floor((s+o6-g)/m));f<a&&(a=f),p>o&&(o=p),_<c&&(c=_),v>l&&(l=v);for(let n=_;n<=v;n++){let i=s-(g+n*m);for(let a=f,o=n*r+f;a<=p;a++,o++){let n=t-(h+a*m),r=n*n+i*i;r<u[o]&&(u[o]=r,d[o]=e)}}}for(let e=c;e<=l;e++)for(let t=a;t<=o;t++){let n=e*r+t;d[n]>=0&&T6(f,n*d6,s[n],y,h+t*m,g+e*m,d[n])}e=t}for(let e=0;e<p;e++)s[e]=E6(f,e*d6,s[e]),l[e]=eb(f[e*d6+5])}if(e.isl){let e=this.isl.E;for(let o=0,s=0;o<i;o++)for(let i=0;i<r;i++,s++){let r=t+i*a,c=n+o*a,u=e[(c<0?0:c>2048?2048:c)*2049+(r<0?0:r>2048?2048:r)];u<l[s]&&(l[s]=u)}}for(let e=0;e<p;e++)c[e]=s[e];return o}flood(e,t,n,r,i,a,o,s,c,l,u){let d=c*l,f=this.wx,p=this.wz,m=this.body.map((e,t)=>t).filter(e=>{let t=this.body[e],n=t.reach;return t.x1>=i-n&&t.x0<=o+n&&t.z1>=a-n&&t.z0<=s+n});if(!m.length)return;for(let e=0;e<d;e++)r[e*6]=1e9;let h=e=>{let r=e.reach;t.fill(r*r,0,d),n.fill(-1,0,d);let m=!1;for(let d=e.a;d<e.b;d++){let e=f[d],h=p[d];if(e<i-r||e>o+r||h<a-r||h>s+r)continue;m=!0;let g=Math.max(0,Math.ceil((e-r-i)/u)),_=Math.min(c-1,Math.floor((e+r-i)/u)),v=Math.max(0,Math.ceil((h-r-a)/u)),y=Math.min(l-1,Math.floor((h+r-a)/u));for(let r=v;r<=y;r++){let o=h-(a+r*u);for(let a=g,s=r*c+g;a<=_;a++,s++){let r=e-(i+a*u),c=r*r+o*o;c<t[s]&&(t[s]=c,n[s]=d)}}}return m},g=!1;for(let e of m)if(!this.body[e].lake&&h(this.body[e])){g=!0;for(let e=0,t=0;e<l;e++)for(let o=0;o<c;o++,t++)if(n[t]>=0){this.reach(n[t],i+o*u,a+e*u);let s=this.wd-this.wW,c=t*6;s<r[c]&&(r[c]=s,r[c+1]=this.wd,r[c+2]=this.wL,r[c+3]=this.wW)}}if(g)for(let t=0,n=0;t<d;t++,n+=6)r[n]<1e9&&(e[t]=tb(e[t],r[n+1],r[n+2],r[n+3]));for(let t of m){let o=this.body[t];if(!o.lake)continue;h(o);let s=Array.from({length:l},()=>[]);for(let e=o.a,t=o.b-1;e<o.b;t=e++){let n=p[e]<p[t]?p[e]:p[t],r=p[e]<p[t]?p[t]:p[e];for(let i=Math.max(0,Math.floor((n-a)/u));i<=Math.min(l-1,Math.floor((r-a)/u)+1);i++){let n=a+i*u;p[e]>n!=p[t]>n&&s[i].push((f[t]-f[e])*(n-p[e])/(p[t]-p[e])+f[e])}}for(let t=0,d=0;t<l;t++){let l=s[t],f=a+t*u;for(let t=0;t<c;t++,d++){let a=i+t*u,s=!1;for(let e=0;e<l.length;e++)a<l[e]&&(s=!s);if(!s&&n[d]<0)continue;let c=1e9;n[d]>=0&&(this.reach(n[d],a,f),c=this.wd),e[d]=nb(e[d],s,c,this.wl[o.a],r[d*6])}}}}tile(e,t,n){let r=this.sec(e+4>>3,t+4>>3);if(!r)throw Error(`조각 ${e},${t} 의 판이 없다`);let i=(e+4&7)*256,a=(t+4&7)*256,{F:o,E:s}=this.grid(r,i-2,a-2,260,260,1),c=n.relief[0];n.tx=e,n.tz=t;for(let e=0,t=0;e<256;e++){let r=(e+2)*260+2;n.H.set(o.subarray(r,r+256),e*256),n.E.set(s.subarray(r,r+256),e*256);for(let e=0,n=r;e<256;e++,n++,t+=4){let e=o[n-1],r=o[n+1],i=o[n-260],a=o[n+260],s=o[n],l=(r-e)/4,u=(a-i)/4,d=127/Math.sqrt(1+l*l+u*u),f=128+((e+r+i+a)/4-s)*90,p=(s+8)/14*255;c[t]=128-l*d,c[t+1]=128-u*d,c[t+2]=f<0?0:f>255?255:f,c[t+3]=p<0?0:p>255?255:p}}for(let e=1;e<9;e++){let t=n.relief[e-1],r=n.relief[e],i=256>>e,a=i*8;for(let e=0,n=0;e<i;e++)for(let o=0;o<i;o++){let i=e*2*a+o*8;for(let e=0;e<4;e++,n++)r[n]=t[i+e]+t[i+e+4]+t[i+a+e]+t[i+a+e+4]+2>>2}}let{mask:l,tone:u,stone:d,kit:f}=n;if(r.isl){let e=this.isl.mask;for(let t=0;t<128;t++){let n=(((a>>1)+t)*1025+(i>>1))*4;l.set(e.subarray(n,n+512),t*512)}for(let e=0;e<16384;e+=4)u[e]=u[e+1]=u[e+2]=d[e]=d[e+1]=d[e+2]=85,u[e+3]=0,d[e+3]=255;f.fill(0);return}let p=r.i0+i,m=r.j0+a,h=this.seaIn(r,i,a),g=this.g4,_=g3.slice(4).map((e,t)=>new S3(t+4,p-_3,m-_3,p+254+_3,m+254+_3));for(let e=0,t=0;e<256;e+=2)for(let n=0;n<256;n+=2,t+=4){let s=(e+2)*260+n+2,c=(o[s+2]-o[s-2])/8,v=(o[s+520]-o[s-520])/8;if(this.blend(r,i+n,a+e),this.fast(_,p+n,m+e),this.kinds(r,i+n,a+e,o[s],Math.sqrt(c*c+v*v),h),l[t]=n3(g[0]),l[t+1]=n3(g[1]),l[t+2]=n3(g[2]),l[t+3]=n3(g[3]),!(n&2)&&!(e&2)){let t=((e>>2)*64+(n>>2))*4;for(let e=0;e<3;e++)u[t+e]=n3(this.par(f3+e)/3),d[t+e]=n3(this.par(p3+e)/3);u[t+3]=n3(this.cold(o[s])),d[t+3]=n3(this.par(u3));for(let e=0;e<4;e++)f[t+e]=n3(this.par(d3+e))}}}under(e,t,n,r){let i=e.R,a=(e.i0+t)*2,o=(e.j0+n)*2;r.fill(1e9);for(let t=0,n=0;t<e.n;t++,n+=c6){let e=i[n],t=i[n+2],s=i[n+6]+1.8,c=i[n+5];if(i[n+7]&3||e<a-40||e>a+552||t<o-40||t>o+552)continue;let l=Math.ceil(s/2);for(let u=-l;u<=l;u++){let d=s*u/l,f=(e+i[n+4]*d-a)/16,p=(t-i[n+3]*d-o)/16,m=i[n+1]-d*c*(1+c*c/3)-1.2;for(let e=Math.floor(p-.07),t=Math.floor(p+.07)+1;e<=t;e++)for(let t=Math.floor(f-.07),n=Math.floor(f+.07)+1;t<=n;t++)t>=0&&e>=0&&t<=32&&e<=32&&m<r[e*33+t]&&(r[e*33+t]=m)}}}block(e,t){let n=this.sec(e+4>>3,t+4>>3);if(!n)throw Error(`블록 ${e},${t} 의 판이 없다`);let r=(e+4&7)*256,i=(t+4&7)*256,a=n.isl?2:1,o=65+a*2,{F:s,E:c}=this.grid(n,r-a*4,i-a*4,o,o,4),l=new Float32Array(3675),u=new Int8Array(4900),d=new Uint8Array(4900),f=this.seaIn(n,r,i),p=this.g4,m=this.isl?.mask,h=[0,0,0],g=this.top??=new Float64Array(1089);this.under(n,r,i,g);for(let e=0;e<=32;e++)for(let t=0;t<=32;t++){let _=r+t*8,v=i+e*8,y=(e*2+a)*o+t*2+a,b=_===0||_===2048?0:1,x=v===0||v===2048?0:1,S=s[y],C=S,w=(c[y]-32)/4;if(n.isl){if(w<24)for(let e=-2*x;e<=2;e++)for(let t=-2*b;t<=2;t++){let n=y+e*o+t,r=(c[n]-32)/4;r<w&&(w=r),r<4&&s[n]<C&&(C=s[n])}w<=9.6&&(C-=1.92*(1-t3(4,9.6,w)))}let T=g[e*33+t];C>T&&(C=T);let E=(s[y+1]-s[y-b])/(8+8*b),D=(s[y+o]-s[y-x*o])/(8+8*x),O=127/Math.sqrt(1+E*E+D*D),k=(e+1)*35+t+1;l[k*3]=_*2-2048,l[k*3+1]=C,l[k*3+2]=v*2-2048,u[k*4]=Math.floor(.5-E*O),u[k*4+1]=Math.floor(O+.5),u[k*4+2]=Math.floor(.5-D*O);let A=0;if(n.isl){let e=((v>>1)*1025+(_>>1))*4;for(let t=0;t<4;t++)p[t]=m[e+t]/255;this.mr[0]=0,this.mw[0]=1,this.mn=1}else this.blend(n,_,v),this.spots(n.i0+_,n.j0+v),this.kinds(n,_,v,S,Math.sqrt(E*E+D*D),f),A=this.cold(S);n.isl||(u[k*4+3]=Math.floor(this.par(u3)*127+.5));let[j,M,N,ee]=p,P=this.par(d3),te=this.par(14),ne=this.par(15),re=this.par(16),ie=(e,t,n)=>e+(t-e)*n;for(let e=0;e<3;e++){let t=ie(e6.grass[e],e6.farm[e],M*.65);t=ie(t,e6.sand[e],ee>P?ee:P),t=ie(t,e6.crust[e],te),t=ie(t,e6.ash[e],ne),t=ie(t,e6.ice[e],re)*this.par(f3+e),t=ie(t,e6.wood[e]*this.par(m3+e),j),h[e]=ie(t,e6.rock[e]*this.par(p3+e),N)}for(let e=0;e<3;e++)d[k*4+e]=n3(Math.sqrt(h[e]<0?0:h[e]));d[k*4+3]=n3(A)}for(let e=0;e<35;e++)for(let t=0;t<35;t++){let n=t<1?1:t>33?33:t,r=e<1?1:e>33?33:e;if(n===t&&r===e)continue;let i=e*35+t,a=r*35+n;l[i*3]=l[a*3],l[i*3+1]=l[a*3+1]-22,l[i*3+2]=l[a*3+2];for(let e=0;e<4;e++)u[i*4+e]=u[a*4+e],d[i*4+e]=d[a*4+e]}return{bx:e,bz:t,pos:l,nor:u,col:d}}},ab=2048,ob=2049,sb=()=>({road:null,i:0,f:0,lat:0,d:99,half:0}),cb=()=>({y:0,nx:0,ny:1,nz:0,surface:`grass`,grip:1,drag:0,spot:sb()}),lb=2048,ub=1024,db=16,fb=(v4-_4)/db,pb=-(_4+ab)/db,mb=(e,t)=>(t+512)*1024+e+512,hb=class{key;at;many;low;list;constructor(e){let t=10;for(;1<<t<e.length/4;)t++;let n=1<<t;this.low=32-t,this.key=new Int32Array(n).fill(-1),this.at=new Int32Array(n),this.many=new Int32Array(n),this.list=new Int32Array(e.length);let r=new Int32Array(e.length);for(let t=0;t<e.length;t++){let i=Math.imul(e[t],0x9e3779b1)>>>this.low;for(;this.key[i]!==-1&&this.key[i]!==e[t];)i=i+1&n-1;this.key[i]=e[t],this.many[i]++,r[t]=i}let i=0;for(let e=0;e<n;e++)this.at[e]=i,i+=this.many[e];let a=this.at.slice();for(let t=0;t<e.length;t++)this.list[a[r[t]]++]=t}from=0;to=0;get(e){let t=this.key.length,n=Math.imul(e,0x9e3779b1)>>>this.low;for(;;){let r=this.key[n];if(r===e)return this.from=this.at[n],this.to=this.from+this.many[n],!0;if(r===-1)return!1;n=n+1&t-1}}},gb=class t{roads;courses;places;lake;river;H;E8;mask;MN=1025;frames=new E4;stream=null;win=null;tex=null;who=new Int32Array(64).fill(-1);gen=null;atlas=null;biomes=[];waters=[];secs=new Map;pure=new Uint8Array(64);spans=new Map;bins;rid;rix;constructor(e,t,n,r){let i=(e.hi-e.lo)/65535,a=this.H=new Float32Array(t.length);for(let n=0;n<a.length;n++)a[n]=e.lo+t[n]*i;this.E8=n,this.rim=Uint16Array.from({length:8196},(e,n)=>{let r=n/2049|0,i=n%2049;return t[r<2?i*2049+r*2048:(r-2)*2048*2049+i]}),this.mask=r,this.courses=e.courses,this.places=e.places,this.lake=e.lake,this.river=e.river;for(let t=0;t<e.river.x.length;t++)for(let n=-1;n<2;n++)for(let r=-1;r<2;r++){let i=(Math.floor((e.river.x[t]+ab)/32)+n)*512+Math.floor((e.river.z[t]+ab)/32)+r,a=this.brook.get(i);a?a.push(e.river.x[t],e.river.z[t],e.river.y[t]):this.brook.set(i,[e.river.x[t],e.river.z[t],e.river.y[t]])}this.roads=e.roads.map((e,t)=>{let n=e.x.length,r=e=>Float32Array.from(e),i=Float64Array.from(e.x,Math.fround),a=Float64Array.from(e.z,Math.fround),o=new Float32Array(n),s=new Float32Array(n),c=new Float32Array(n),l=new Float32Array(n),u=new Uint8Array(n),d=new Uint8Array(n);for(let e=1;e<n;e++)o[e]=o[e-1]+Math.hypot(i[e]-i[e-1],a[e]-a[e-1]);for(let e=0;e<n;e++){let t=Math.max(e-1,0),r=Math.min(e+1,n-1),o=Math.hypot(i[r]-i[t],a[r]-a[t]);s[e]=(i[r]-i[t])/o,c[e]=(a[r]-a[t])/o}for(let e=1;e<n-1;e++)l[e]=(s[e+1]*c[e-1]-c[e+1]*s[e-1])/(o[e+1]-o[e-1]);for(let[t,r]of e.tunnel)u.fill(1,Math.max(t-5,0),Math.min(r+1+5,n));for(let[t,n]of e.bridge)d.fill(1,t,n+1);return{id:t,name:e.name,kind:e.kind,n,length:o[n-1],start:e.start,end:e.end,x:i,y:r(e.y),z:a,s:o,bank:r(e.bank),half:r(e.half),tx:s,tz:c,curv:l,left:Int8Array.from(e.left),right:Int8Array.from(e.right),tunnel:u,bridge:d}}),this.index()}rim;old=null;get E(){if(!this.old){let e=this.E8,t=this.old=new Float32Array(e.length);for(let n=0;n<t.length;n++)t[n]=(e[n]-32)/4}return this.old}index(){let e=0,t=0;for(let t of this.roads)for(let n=0;n<t.n;n++)e+=t.half[n]>10?3:1;let n=new Int32Array(e);this.rid=new Uint16Array(e),this.rix=new Int32Array(e);for(let e of this.roads)for(let r=0;r<e.n;r++)for(let i=e.half[r]>10?8:0,a=-i;a<=i;a+=8,t++)this.rid[t]=e.id,this.rix[t]=r,n[t]=this.bin(e.x[r]+e.tz[r]*a,e.z[r]-e.tx[r]*a);this.bins=new hb(n)}join(e){this.atlas=e.atlas,this.biomes=e.biomes,this.waters=e.water;let t=this.roads.length;for(let t of e.roads){if(t.id!==this.roads.length)throw Error(`길 번호 ${t.id} 가 자리 ${this.roads.length} 와 다르다`);this.roads.push(E3(t))}for(let e of this.roads.slice(t))for(let n of[`start`,`end`])if(e[n]===-2){let r=n===`start`?0:e.n-1;for(let n of this.roads.slice(0,t))for(let t of[`start`,`end`]){let i=t===`start`?0:n.n-1;n[t]===-1&&Math.hypot(n.x[i]-e.x[r],n.z[i]-e.z[r])<3&&(n[t]=-2)}}this.gen=new ib(e.biomes,e.roads,e.water,this.rim,{H:this.H,E:this.E8,mask:this.mask}),this.index(),this.pure.fill(1);for(let e of this.roads.slice(t))for(let t=0;t<e.n;t+=8){let n=e.x[t]+ab,r=e.z[t]+ab;if(!(n<-64||r<-64||n>4160||r>4160))for(let e=Math.floor((r-64)/512);e<=Math.floor((r+64)/512);e++)for(let t=Math.floor((n-64)/512);t<=Math.floor((n+64)/512);t++)t>=0&&e>=0&&t<8&&e<8&&(this.pure[e*8+t]=0)}for(let e of this.roads){let t=0,n=x4(b4(e.x[0]),b4(e.z[0])),r=r=>{let i=this.spans.get(n);i||this.spans.set(n,i=[]),i.push({r:e,a:t,b:r})};for(let i=1;i<e.n;i++){let a=x4(b4(e.x[i]),b4(e.z[i]));a!==n&&(r(i),t=i,n=a)}t<e.n-1&&r(e.n-1)}let n=e=>new Uint8Array(e*e*4);this.win={H:new Float32Array(lb*lb),E:new Uint8Array(lb*lb),mask:n(ub),tone:n(512),stone:n(512),kit:n(512)};let r=(e,t=0)=>{let n=new xc(null,e,e,M);return n.wrapS=n.wrapT=c,n.magFilter=m,n.minFilter=t?g:m,n.generateMipmaps=!1,t&&(n.mipmaps=Array.from({length:t},(t,n)=>({data:new Uint8Array,width:e>>n,height:e>>n}))),n.source.dataReady=!1,n.needsUpdate=!0,n};this.tex={relief:r(lb,9),mask:r(ub),tone:r(512),stone:r(512),kit:r(512)}}through(e){return this.spans.get(e)??[]}add(e){this.secs.set(x4(e.kx,e.kz),e)}drop(e){this.secs.delete(e),this.gen?.drop(e)}sheets(){return[...this.secs.values()]}has(e,t){return e===0&&t===0||t8(e,t)&&this.secs.has(x4(e,t))}deep(e,t){let n=this.gen;if(!n)return!1;if(n.has(e,t))return!0;let r=t8(e,t)?this.secs.get(x4(e,t)):void 0;return r?(n.add(r),!0):!1}own(e,t){return this.who[(t+4&7)*8+(e+4&7)]===mb(e,t)}put(e){let t=this.win,n=e.tx+4&7,r=e.tz+4&7;for(let i=0,a=r*256*lb+n*256,o=0;i<256;i++,a+=lb,o+=256)t.H.set(e.H.subarray(o,o+256),a),t.E.set(e.E.subarray(o,o+256),a);for(let i=0,a=(r*128*ub+n*128)*4,o=0;i<128;i++,a+=ub*4,o+=512)t.mask.set(e.mask.subarray(o,o+512),a);for(let i=0,a=(r*64*512+n*64)*4,o=0;i<64;i++,a+=2048,o+=256)t.tone.set(e.tone.subarray(o,o+256),a),t.stone.set(e.stone.subarray(o,o+256),a),t.kit.set(e.kit.subarray(o,o+256),a);this.who[r*8+n]=mb(e.tx,e.tz)}hAt(e,t){let n=e+1024,r=t+1024,i=n>>8,a=r>>8;return this.who[(a&7)*8+(i&7)]===mb(i-4,a-4)?this.win.H[(r&2047)*lb+(n&2047)]:i>=0&&a>=0&&n<=2048&&r<=2048&&(!this.gen||i<8&&a<8&&this.pure[a*8+i])?this.H[r*ob+n]:this.deep(n>>11,r>>11)?this.gen.landAt(e,t):this.rough(e*2,t*2)}eAt(e,t){let n=e+1024,r=t+1024,i=n>>8,a=r>>8;return this.who[(a&7)*8+(i&7)]===mb(i-4,a-4)?(this.win.E[(r&2047)*lb+(n&2047)]-32)/4:i>=0&&a>=0&&n<=2048&&r<=2048&&(!this.gen||i<8&&a<8&&this.pure[a*8+i])?(this.E8[r*ob+n]-32)/4:this.deep(n>>11,r>>11)?this.gen.edgeAt(e,t):55}rough(e,t){let r=this.atlas;if(!r)return this.grid(e,t);let i=n((e-_4)/64,0,1023.999),a=n((t-_4)/64,0,1023.999),o=Math.floor(i),s=Math.floor(a),c=i-o,l=a-s,u=s*1025+o,d=r.H;return((d[u]*(1-c)+d[u+1]*c)*(1-l)+(d[u+1025]*(1-c)+d[u+1026]*c)*l)*.25}static async load(e,n=()=>{}){let r=0,i=t=>fetch(`${e}world/${t}`).then(e=>{if(!e.ok)throw Error(`${t} ${e.status}`);return t.endsWith(`json`)?e.json():e.arrayBuffer()}).then(e=>(n(++r/4),e)),[a,o,s,c]=await Promise.all([i(`world.json`),i(`height.bin`),i(`edge.bin`),i(`mask.bin`)]);return new t(a,new Uint16Array(o),new Uint8Array(s),new Uint8Array(c))}bin(e,t){return n(Math.floor((t+ab)/db)+pb,0,fb-1)*fb+n(Math.floor((e+ab)/db)+pb,0,fb-1)}grid(e,t){let r=this.H,i=n((e+ab)/2,0,2047.999),a=n((t+ab)/2,0,2047.999),o=Math.floor(i),s=Math.floor(a),c=i-o,l=a-s,u=s*ob+o;return(r[u]*(1-c)+r[u+1]*c)*(1-l)+(r[u+ob]*(1-c)+r[u+ob+1]*c)*l}land(e,t){if(!this.atlas)return this.grid(e,t);let n=(e+ab)/2,r=(t+ab)/2,i=Math.floor(n),a=Math.floor(r),o=n-i,s=r-a;if((i&255)<255&&(a&255)<255&&this.who[(a>>8&7)*8+(i>>8&7)]===mb((i>>8)-4,(a>>8)-4)){let e=this.win.H,t=(a&2047)*lb+(i&2047);return(e[t]*(1-o)+e[t+1]*o)*(1-s)+(e[t+lb]*(1-o)+e[t+lb+1]*o)*s}let c=i-1024,l=a-1024;return(this.hAt(c,l)*(1-o)+this.hAt(c+1,l)*o)*(1-s)+(this.hAt(c,l+1)*(1-o)+this.hAt(c+1,l+1)*o)*s}edge(e,t){let r=(e+ab)/2,i=(t+ab)/2,a=this.atlas?1e9:2047.999,o=this.atlas?-1e9:0,s=n(r,o,a),c=n(i,o,a),l=Math.floor(s),u=Math.floor(c),d=s-l,f=c-u,p=l-1024,m=u-1024;return(this.eAt(p,m)*(1-d)+this.eAt(p+1,m)*d)*(1-f)+(this.eAt(p,m+1)*(1-d)+this.eAt(p+1,m+1)*d)*f}kind(e,t,r){let i=Math.round((e+ab)/4),a=Math.round((t+ab)/4);if(this.who[(a>>7&7)*8+(i>>7&7)]===mb((i>>7)-4,(a>>7)-4))return this.win.mask[((a&1023)*ub+(i&1023))*4+r]/255;if(!this.atlas||i>=0&&a>=0&&i<1024&&a<1024)return this.mask[(n(a,0,1024)*1025+n(i,0,1024))*4+r]/255;let o=this.cover(e,t,xb);return r===0?o.wood:r===1?o.farm:r===2?o.rock:o.sand}cover(e,t,r){let i=Math.floor((e+ab)/4+.5),a=Math.floor((t+ab)/4+.5),o=Math.floor((e+ab)/8+.5),s=Math.floor((t+ab)/8+.5),c=this.win,l=b4(e),u=b4(t);if(c&&this.own((i>>7)-4,(a>>7)-4)&&this.own((o>>6)-4,(s>>6)-4)&&this.has(l,u)){let e=((a&1023)*ub+(i&1023))*4,t=((s&511)*512+(o&511))*4,n=c.mask,d=c.kit;return r.wood=n[e]/255,r.farm=n[e+1]/255,r.rock=n[e+2]/255,r.sand=n[e+3]/255,r.snow=c.tone[t+3]/255,r.damp=c.stone[t+3]/255,r.dune=d[t]/255,r.crust=d[t+1]/255,r.ash=d[t+2]/255,r.ice=d[t+3]/255,r.bio=this.bio(o,s,l,u),r}return this.deep(l,u)?this.gen.coverAt(e,t,r):(Object.assign(r,S4()),this.atlas?(r.bio=this.atlas.bio[n(Math.round((t-_4)/64),0,1024)*1025+n(Math.round((e-_4)/64),0,1024)],r):(r.wood=this.kind(e,t,0),r.farm=this.kind(e,t,1),r.rock=this.kind(e,t,2),r.sand=this.kind(e,t,3),r))}home(e){return this.biomes[r3(e)]}bio(e,t,n,r){let i=e>>9,a=t>>9,o=this.secs.get(x4(i,a))??(i===0&&a===0?null:this.secs.get(x4(n,r)));if(!o)return 0;let s=(e-o.kx*512)*4,c=(t-o.kz*512)*4,l=Math.min(c+8>>4,129)*130+Math.min(s+8>>4,129);return o.gt[l]<128?o.ga[l]:o.gb[l]}blend(e,t,n){let r=b4(e),i=b4(t),a=this.has(r,i)?this.secs.get(x4(r,i)):void 0;if(!a)return n.a=n.b=n.t=0,n;let o=Math.min(Math.floor((t-g4*i+ab)/32+.5),129)*130+Math.min(Math.floor((e-g4*r+ab)/32+.5),129);return n.a=a.ga[o],n.b=a.gb[o],n.t=a.gt[o]/255,n}waterAt(e,t){let n=b4(e),r=b4(t),i=-1/0;if(n===0&&r===0){if(i=e>780?0:-1/0,this.pond(e,t))i=this.lake.level;else{let n=this.brook.get(n8(e,t));if(n)for(let r=0,a=34.81;r<n.length;r+=3){let o=(n[r]-e)**2+(n[r+1]-t)**2;o<a&&(a=o,i=n[r+2]-.25)}}if(!this.gen)return i}return this.deep(n,r)?Math.max(i,this.gen.waterAt(e,t)):this.atlas&&this.rough(e,t)<0?0:i}nearest(e,t){let n=1/0,r=null,i=0;for(let a of this.roads){let o=a.x,s=a.z;for(let c=0;c<a.n;c+=4){let l=o[c]-e,u=s[c]-t,d=l*l+u*u;d<n&&(n=d,r=a,i=c)}}if(!r)return null;let a=i;for(let o=Math.max(0,a-4);o<=Math.min(r.n-1,a+4);o++){let a=(r.x[o]-e)**2+(r.z[o]-t)**2;a<n&&(n=a,i=o)}return{road:r,i}}find(e,t,n,r=-1,i=1,a=NaN){let o=Math.floor((e+ab)/db)+pb,s=Math.floor((t+ab)/db)+pb,c=this.bins,l=c.list,u=0;n.road=null,n.d=99;for(let n=s-i;n<=s+i;n++)for(let a=o-i;a<=o+i;a++)if(!(a<0||n<0||a>=fb||n>=fb||!c.get(n*fb+a)))for(let n=c.from,i=c.to;n<i;n++){let i=l[n],a=this.rid[i];if(a===r)continue;let o=this.roads[a],s=this.rix[i],c=(o.x[s]-e)**2+(o.z[s]-t)**2,d=0;for(;d<u&&_b[d]!==a;)d++;if(d===u){if(u===64)continue;_b[u]=a,yb[u]=c,vb[u++]=s}else c<yb[d]&&(yb[d]=c,vb[d]=s)}let d=-1/0;if(a===a&&u>1)for(let n=0;n<u;n++){let r=this.roads[_b[n]];if(!r.bridge[vb[n]])continue;this.lie(r,vb[n],e,t);let i=r.y[Cb]+(r.y[Cb+1]-r.y[Cb])*wb;r.bridge[Cb]&&Eb<.3&&a>=i-3.2&&i>d&&(d=i)}for(let r=0;r<u;r++){let i=this.roads[_b[r]];this.lie(i,vb[r],e,t);let o=Cb,s=wb,c=Eb;if(a===a&&(d>-1e9||i.tunnel[o]||i.bridge[o])){let e=i.y[o]+(i.y[o+1]-i.y[o])*s;if(e<d-4||(i.tunnel[o]?a>e+5:i.bridge[o]&&a<e-3.2))continue}(!n.road||(c<=0&&n.d<=0?i.id<n.road.id:c<n.d))&&(n.road=i,n.i=o,n.f=s,n.lat=Tb,n.d=c,n.half=e8)}return n}covered(e,t,n){let r=Math.floor((e+ab)/db)+pb,i=Math.floor((n+ab)/db)+pb,a=this.bins,o=a.list,s=0;for(let t=i-1;t<=i+1;t++)for(let i=r-1;i<=r+1;i++)if(!(i<0||t<0||i>=fb||t>=fb||!a.get(t*fb+i)))for(let t=a.from,r=a.to;t<r;t++){let r=o[t],i=this.rid[r],a=this.roads[i],c=this.rix[r];if(!a.tunnel[c]&&!a.bridge[c])continue;let l=(a.x[c]-e)**2+(a.z[c]-n)**2,u=0;for(;u<s&&_b[u]!==i;)u++;if(u===s){if(s===64)continue;_b[s]=i,yb[s]=l,vb[s++]=c}else l<yb[u]&&(yb[u]=l,vb[u]=c)}for(let r=0;r<s;r++){let i=this.roads[_b[r]];this.lie(i,vb[r],e,n);let a=Cb;if(Eb>.4)continue;let o=t-i.y[a]-(i.y[a+1]-i.y[a])*wb;if(i.tunnel[a]?o>-2&&o<6.5:i.bridge[a]&&(o<-1.5||i.bridge[a]===9&&i.id>=12&&o<4))return!0}return!1}lie(e,t,r,i){let a=t;(r-e.x[a])*e.tx[a]+(i-e.z[a])*e.tz[a]<0&&a>0&&a--,a>e.n-2&&(a=e.n-2);let o=e.x[a+1]-e.x[a],s=e.z[a+1]-e.z[a],c=o*o+s*s,l=((r-e.x[a])*o+(i-e.z[a])*s)/c,u=n(l,0,1),d=r-e.x[a]-o*u,f=i-e.z[a]-s*u,p=e.tx[a]+(e.tx[a+1]-e.tx[a])*u,m=e.tz[a]+(e.tz[a+1]-e.tz[a])*u,h=(d*m-f*p)/Math.hypot(p,m),g=l<0?-l:l>1?l-1:0,_=e.half[a]+(e.half[a+1]-e.half[a])*u,v=Math.abs(h)-_;g>.02&&(a===0||a===e.n-2)&&(v=Math.max(v,g*Math.sqrt(c))),Cb=a,wb=u,Tb=h,Eb=v,e8=_}roadY(e,t,n){let r=e.road,i=e.i,a=e.f,o=r.y[i]+(r.y[i+1]-r.y[i])*a,s=r.bank[i]+(r.bank[i+1]-r.bank[i])*a,c=e.lat>0?r.left[i]:r.right[i];return this.profile(r,o,s,e.half,e.lat,c,r8(r,i)?NaN:this.land(t,n))}profile(t,r,i,a,o,s,c){let l=Math.abs(o),u=l-a,d=t.kind===`gravel`,f=r-Math.tan(i)*n(o,-a-1.5,a+1.5)-(d?.0045*Math.min(l,a)**2:.011*Math.min(l,a)*(1-Math.min(1,Math.abs(i)*14)));if(u<=0)return f;if(c!==c)return f+(u>.05&&t.kind!==`gravel`?.11:0);if(s===-1)return f+(c-f)*e(.2,2.6,u);let p=t.kind===`town`?.11*e(0,.1,u)*(1-e(1.7,2.6,u)):-.045*e(0,.5,u),m=t.kind===`town`?0:(t.kind===`coast`||t.kind===`high`?.1:.2)*e(1.1,2.1,u)*(1-e(2.4,3.6,u));return(f+p)*(1-e(1.4,4.4,u))+c*e(1.4,4.4,u)-m}height(e,t,n=NaN){let r=this.find(e,t,bb,-1,1,n);return r.road&&r.d<5?this.roadY(r,e,t):this.land(e,t)}slick=1;sample(e,t,n,r=NaN){let i=this.find(e,t,n.spot,-1,1,r),a=i.road!==null&&i.d<5,o=.35,s=n.y=a?this.roadY(i,e,t):this.land(e,t),c,l;if(a&&i.d<0){let e=i.road,t=i.i,n=Math.max(t-1,0),r=Math.min(t+2,e.n-1),a=(e.y[r]-e.y[n])/(e.s[r]-e.s[n]),o=-Math.tan(e.bank[t]+(e.bank[t+1]-e.bank[t])*i.f),s=e.tx[t],u=e.tz[t];c=a*s+o*u,l=a*u-o*s}else c=(this.height(e+o,t,r)-this.height(e-o,t,r))/(2*o),l=(this.height(e,t+o,r)-this.height(e,t-o,r))/(2*o);let u=1/Math.sqrt(1+c*c+l*l);n.nx=-c*u,n.ny=u,n.nz=-l*u;let d=!this.atlas||e>=-2048&&t>=-2048&&e<2048&&t<2048?null:this.cover(e,t,Sb),f=d?d.snow:0;if(a&&i.d<.1){let e=i.road.kind===`gravel`;n.surface=e?`gravel`:`asphalt`,n.grip=e?.74:.92,n.drag=e?.12:0,f>.5&&!r8(i.road,i.i)&&(n.surface=`snow`)}else if(d?s<this.waterAt(e,t)-.05:s<-.05||this.inLake(e,t,s))n.surface=`water`,n.grip=.35,n.drag=7;else if(d&&d.ice>.5)return n.surface=`ice`,n.grip=.45,n.drag=.1,n;else d&&f>.5?(n.surface=`snow`,n.grip=.62,n.drag=1.4):this.kind(e,t,3)>.5?(n.surface=`sand`,n.grip=.56,n.drag=1.8):this.kind(e,t,2)>.5?(n.surface=`rock`,n.grip=.66,n.drag=.8):(n.surface=`grass`,n.grip=.58,n.drag=1);return n.surface!==`water`&&(n.grip*=f>0&&!(i.road&&i.d<.1&&i.road.tunnel[i.i])?this.slick+(Math.min(this.slick,.72)-this.slick)*f:this.slick),n}brook=new Map;inRiver(e,t,n=5.9){if(Math.abs(e)>2112||Math.abs(t)>2112)return!1;let r=this.brook.get(n8(e,t));if(r){for(let i=0;i<r.length;i+=3)if((r[i]-e)*(r[i]-e)+(r[i+1]-t)*(r[i+1]-t)<n*n)return!0}return!1}inLake(e,t,n){return n<this.lake.level-.1&&this.pond(e,t)}pond(e,t){if(!(e<-660&&e>-1090&&t>-60&&t<900))return!1;let n=this.lake.x,r=this.lake.z,i=!1;for(let a=0,o=n.length-1;a<n.length;o=a++)r[a]>t!=r[o]>t&&e<(n[o]-n[a])*(t-r[a])/(r[o]-r[a])+n[a]&&(i=!i);return i}at(e,t,r,i){let a=n(Math.floor(t),0,e.n-2),o=n(t-a,0,1),s=e.tx[a]+(e.tx[a+1]-e.tx[a])*o,c=e.tz[a]+(e.tz[a+1]-e.tz[a])*o,l=1/Math.hypot(s,c);i.x=e.x[a]+(e.x[a+1]-e.x[a])*o+c*l*r,i.z=e.z[a]+(e.z[a+1]-e.z[a])*o-s*l*r;let u=e.half[a]+(e.half[a+1]-e.half[a])*o,d=e.y[a]+(e.y[a+1]-e.y[a])*o,f=e.bank[a]+(e.bank[a+1]-e.bank[a])*o,p=Math.abs(r)-u;return i.y=this.profile(e,d,f,u,r,r>0?e.left[a]:e.right[a],p<=0?0:r8(e,a)?NaN:this.land(i.x,i.z)),i}},_b=new Int32Array(64),vb=new Int32Array(64),yb=new Float64Array(64),bb=sb(),xb=S4(),Sb=S4(),Cb=0,wb=0,Tb=0,Eb=0,e8=0,t8=(e,t)=>e>=-8&&t>=-8&&e<8&&t<8,n8=(e,t)=>Math.floor((e+ab)/32)*512+Math.floor((t+ab)/32),r8=(e,t)=>e.bridge[t]>0||e.tunnel[t]>0&&e.tunnel[t]!==20,i8=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],a8=(e,t,n)=>{let r=e[1]*t[2]-e[2]*t[1],i=e[2]*t[0]-e[0]*t[2],a=e[0]*t[1]-e[1]*t[0];return n[0]=r,n[1]=i,n[2]=a,n},o8=e=>{let t=1/(Math.sqrt(i8(e,e))||1);return e[0]*=t,e[1]*=t,e[2]*=t,e},s8=(e,t,n,r)=>(e[0]=t,e[1]=n,e[2]=r,e),c8=(e,t,n)=>(e[0]+=t[0]*n,e[1]+=t[1]*n,e[2]+=t[2]*n,e),l8=(e,t)=>(e[0]=t[0],e[1]=t[1],e[2]=t[2],e),u8=0,d8=1,f8=2,p8=3,m8=()=>({d:99,n:[0,1,0],kind:u8}),h8=6.05,g8=3.3,_8=3.751,v8=2.5,y8=2.1,b8=[1,1],x8=(e,t)=>!e||!e.tunnel[t]||e.tunnel[t]===20?null:e.id<12?b8:w4(e.half[t]),S8=[[.9,.14,2.15],[-.9,.14,2.15],[.9,.14,-2.15],[-.9,.14,-2.15],[.68,1.12,.7],[-.68,1.12,.7],[.68,1.1,-1.2],[-.68,1.1,-1.2]],C8=class{car;body;map;solids;K;mode=0;back=0;down=0;press=0;rise=0;landing=!1;fall=!1;tank=1;limited=!1;vy=0;gap=0;hit=0;at={x:0,y:0,z:0,nx:0,nz:0,kind:`rock`};thud=0;X=[1,0,0];N=[0,1,0];Z=[0,0,1];yaw=0;vx=0;vz=0;vn=0;gx=0;gz=0;load=i;h=[0,0,0,0];P=[0,0,0];U=[0,0,0];A=[0,0,0];wp=0;wr=0;lost=0;since=9;W=[0,0,0];psi=0;turn=0;hold=0;bore=!1;t=0;L=[1,0,0];F=[0,0,1];a=[0,0,0];b=[0,0,0];e=[0,0,0];T=[[0,0,0],[0,0,0],[0,0,0]];sp=sb();ft=cb();sk=m8();s2=m8();constructor(e,t,n,r,i){this.car=e,this.body=t,this.map=n,this.solids=r,this.K=i}reset(){this.mode=0,this.back=this.down=this.press=this.rise=this.vy=this.hit=this.thud=this.turn=this.gap=this.dodge=0,this.landing=this.fall=this.bore=!1,this.since=9}aim(){let e=Math.sin(this.yaw),t=Math.cos(this.yaw),{X:n,Z:r,L:i,F:a}=this;for(let o=0;o<3;o++)a[o]=n[o]*e+r[o]*t,i[o]=n[o]*t-r[o]*e}inside(e,t,n){let r=this.map.find(e,n,this.sp,-1,1,t-(this.bore?5:2.4)),i=r.road,a=this.bore?5:0,o=x8(i,r.i);if(!i||!o||Math.abs(r.lat)>h8*o[0]+.4+a)return!1;let s=t-i.y[r.i]-(i.y[Math.min(r.i+1,i.n-1)]-i.y[r.i])*r.f;return s>-1.5-a&&s<7.051*o[1]+.5+a}near(e,t,n,r){let i=this.map,a=r.n;if(this.bore){let a=i.find(e,n,this.sp,-1,1,t-5),o=a.road,s=x8(o,a.i);if(o&&s){let c=h8*s[0],l=g8*s[1],u=_8*s[1],d=a.i,f=Math.min(d+1,o.n-1),p=(o.y[f]-o.y[d])/Math.max(o.s[f]-o.s[d],.1),m=o.tx[d],h=o.tz[d],g=o.y[d]+(o.y[f]-o.y[d])*a.f,_=1/Math.sqrt(1+p*p),v=(t-i.roadY(a,e,n))*_,y=t-g,b,x,S;if(y<l)b=c-Math.abs(a.lat),x=a.lat>0?-1:1,S=0;else{let e=a.lat/c,t=(y-l)/u,n=Math.max(Math.hypot(e,t),.05),r=e/c,i=t/u,o=Math.hypot(r,i)||1;n<.3?(b=3.6,x=0,S=-1):(b=(1-n)*n/o,x=-r/o,S=-i/o)}let C=x*h-S*p*m*_,w=S*_,T=-x*m-S*p*h*_,E=-p*m*_,D=-p*h*_;return r.kind=d8,this.curl(r,v,E,_,D,b,C,w,T)}}let o=t-2.4,s=i.find(e,n,this.sp,-1,1,o),c=s.road!==null&&s.d<5,l;if(c){let c=i.sample(e,n,this.ft,o);if(l=c.y,s8(a,c.nx,c.ny,c.nz),s.road.bridge[s.i]&&t<l-.3)return r.kind=u8,r.d=l-1-t,s8(a,0,-1,0),r}else{l=i.land(e,n);let t=1.6;o8(s8(a,i.land(e-t,n)-i.land(e+t,n),2*t,i.land(e,n-t)-i.land(e,n+t)))}r.kind=u8;let u=c?-1e9:this.sea(e,n,l);l<u&&(l=u,s8(a,0,1,0),r.kind=p8),r.d=(t-l)*a[1];for(let i of this.solids(e,n))for(let a of i.towers(e,n)){let i=e-a.x,o=n-a.z;if(t-a.lo<-1)continue;let s,c=0,l=0,u=0;if(a.r){let e=Math.hypot(i,o)||.001,n=e-a.r,d=t-a.ridge;n>d?(s=n,c=i/e,u=o/e):(s=d,l=1),s<7&&this.join(r,s,c,l,u);continue}let d=i*a.c-o*a.s,f=i*a.s+o*a.c,p=Math.abs(d)-a.w,m=Math.abs(f)-a.h,h=(a.ridge-a.eave)/(a.along?a.w:a.h),g=1/Math.hypot(1,h),_=(t-a.ridge+h*Math.abs(a.along?d:f))*g,v=0,y=0;p>=m&&p>=_?(s=p,v=Math.sign(d)||1):m>=_?(s=m,y=Math.sign(f)||1):(s=_,l=g,a.along?v=Math.sign(d)*h*g:y=Math.sign(f)*h*g),s<7&&this.join(r,s,v*a.c+y*a.s,l,y*a.c-v*a.s)}return r}join(e,t,n,r,i){if(r<.3&&e.kind===u8){let a=e.n,o=a[0],s=a[1],c=a[2],l=e.d;this.curl(e,l,o,s,c,t,n,r,i),t<l+.6&&(e.kind=f8)}else t<e.d&&(e.d=t,s8(e.n,n,r,i),e.kind=f8)}sharp=!1;curl(e,t,n,r,i,a,o,s,c){let l=this.F,u=r*c-i*s,d=i*o-n*c,f=n*s-r*o,p=u*u+d*d+f*f,m=p>1e-4?(l[0]*u+l[1]*d+l[2]*f)**2/p:1,h=this.sharp?0:v8+y8*(1-m),g=Math.max(h-t,0),_=Math.max(h-a,0);return g&&_?(e.d=h-Math.hypot(g,_),o8(s8(e.n,n*g+o*_,r*g+s*_,i*g+c*_))):t<a?(e.d=t,s8(e.n,n,r,i)):(e.d=a,s8(e.n,o,s,c)),e}sea(e,t,n){if(Math.max(Math.abs(e),Math.abs(t))>2048){let r=this.map.waterAt(e,t);return r>n?r:-1e9}return n<0?0:this.map.inLake(e,t,n)?this.map.lake.level:-1e9}floor(e,t,n){let r=this.map,i=r.find(e,n,this.sp,-1,1,t-2.4),a=i.road!==null&&i.d<5,o=a?r.roadY(i,e,n):r.land(e,n);if(this.bore)return o;a&&i.road.bridge[i.i]&&t<o-.6&&(o=r.land(e,n)),o=Math.max(o,this.sea(e,n,o));for(let r of this.solids(e,n))for(let i of r.towers(e,n)){let r=e-i.x,a=n-i.z;if(i.r){Math.hypot(r,a)<i.r&&t>i.ridge-1.5&&(o=Math.max(o,i.ridge));continue}let s=Math.abs(r*i.c-a*i.s),c=Math.abs(r*i.s+a*i.c);if(s<i.w&&c<i.h){let e=i.ridge-(i.ridge-i.eave)*(i.along?s/i.w:c/i.h);t>e-1.5&&(o=Math.max(o,e))}}return o}get built(){return this.mode===1&&this.kind!==u8}get wood(){return this.mode===2&&this.gap<9}room(e,t,n){let r=this.sharp;this.sharp=!0;let i=this.near(e,t,n,this.s2).d;return this.sharp=r,i}clear(e,t){let n=this.sharp;this.sharp=!0;for(let n=0;n<3;n++){let n=this.near(e.x,e.y,e.z,this.s2);if(n.d>=t)break;let r=Math.min(t-n.d,3);e.x+=n.n[0]*r,e.y+=n.n[1]*r,e.z+=n.n[2]*r}this.sharp=n}under(e,t){let{P:r,N:i,F:a,L:o}=this,s=this.sharp;this.sharp=!0;let c=this.near(r[0]+a[0]*t+o[0]*e,r[1]+a[1]*t+o[1]*e,r[2]+a[2]*t+o[2]*e,this.s2);return this.sharp=s,n(-c.d/Math.max(i8(c.n,i),.3),-2.5,.4)}look(e){let t=this.car;if(this.since+=e,this.hit=this.thud=0,this.vy=0,this.back=t.input.boost,this.down+=(0-this.down)*Math.min(1,e*9),this.press+=(0-this.press)*Math.min(1,e*9),this.limited&&(this.tank=Math.min(1,this.tank+e/this.K.tank[1])),t.foot.surface===`water`){let e=this.sea(t.x,t.z,this.map.land(t.x,t.z)),n=this.body;if(e-t.y>.3){this.basis(t.yaw,n.p,n.r),s8(this.P,t.x,n.y,t.z),s8(this.U,t.vx,1.5,t.vz),s8(this.W,0,0,0),this.turn=t.spinRate,this.psi=t.yaw,this.bore=!1,this.go(!1),this.hold=e+1.2;return}}if(t.y-this.body.y>.28&&t.foot.surface!==`water`&&!(t.foot.spot.road&&t.foot.spot.d<5)){this.stick();return}if(this.since<.35)return;if(t.contact<.25){let e=this.body;e.y-t.y>1&&(this.basis(t.yaw,e.p,e.r),s8(this.P,t.x,e.y,t.z),s8(this.U,t.vx,n(e.rising,-20,20),t.vz),s8(this.W,0,0,0),this.turn=t.spinRate,this.psi=t.yaw,this.bore=!1,this.hold=e.y,this.go(!0));return}if(t.foot.surface!==`water`&&(t.up.y<.84||t.u>3&&this.ahead()<this.steep(t.u))){this.stick();return}let r=t.foot.spot,i=r.road,a=Math.sin(t.yaw),o=Math.cos(t.yaw),s=Math.hypot(t.worldVX,t.worldVZ),c=x8(i,r.i);if(i&&c&&Math.abs(r.lat)<h8*c[0]){let e=Math.sign(r.lat),n=(t.worldVX*i.tz[r.i]-t.worldVZ*i.tx[r.i])*e;n>.9&&Math.abs(r.lat)+t.spec.tread/2+t.spec.corner[0][0]*Math.abs(a*i.tz[r.i]-o*i.tx[r.i])>h8*c[0]-v8-y8*(a*i.tz[r.i]-o*i.tx[r.i])**2+.1&&(n<.77*s||s<12)&&this.inside(t.x,t.y,t.z)&&(this.bore=!0,this.stick())}else for(let e of this.solids(t.x,t.z))for(let n of e.towers(t.x,t.z))for(let e=0;e<4;e++){let[r,i]=t.spec.corner[e],c=t.x+r*a+i*o-n.x,l=t.z+r*o-i*a-n.z,u,d,f;if(this.body.y>n.eave-.5)continue;if(n.r){let e=Math.hypot(c,l)||.001;u=e-n.r,d=c/e,f=l/e}else{let e=c*n.c-l*n.s,t=c*n.s+l*n.c,r=Math.abs(e)-n.w,i=Math.abs(t)-n.h,a=r>i;u=a?r:i;let o=Math.sign(a?e:t);if(d=o*(a?n.c:n.s),f=o*(a?-n.s:n.c),(a?i:r)>0)continue}let p=-(t.worldVX*d+t.worldVZ*f);if(u<v8+y8*(a*d+o*f)**2-.1&&u>-.3&&p>.8&&(p<.77*s||s<12)){this.stick();return}}}steep(t){return .84+.11*e(20,55,t)}ahead(){let e=this.car,t=Math.hypot(e.vx,e.vz),n=this.map,r=1.5,i=1;if(t<1)return 1;for(let a=0;a<4;a++){let o=2+t*.055*a,s=e.x+e.vx/t*o,c=e.z+e.vz/t*o,l=n.find(s,c,this.sp,-1,1,e.y-2.4);if(l.road&&l.d<5)return i;let u=(n.land(s+r,c)-n.land(s-r,c))/(2*r),d=(n.land(s,c+r)-n.land(s,c-r))/(2*r);u*e.vx+d*e.vz>0&&(i=Math.min(i,1/Math.sqrt(1+u*u+d*d)))}return i}stick(){let e=this.car,t=this.body,n=this.mode===2,r=e.u,a=e.v;if(n)this.vx=i8(this.U,this.X),this.vz=i8(this.U,this.Z),this.vn=i8(this.U,this.N),e.spinRate=this.turn;else{this.basis(e.yaw,t.p,t.r),s8(this.P,e.x,t.y,e.z),this.vx=a,this.vz=r,this.vn=0;for(let e=0;e<3;e++)this.U[e]=this.X[e]*a+this.Z[e]*r;this.h.fill(0)}t.local(!n),this.yaw=0,this.lost=0,this.mode=1,this.since=0,this.landing=this.fall=!1,this.load=i,e.contact=1,e.gear<1&&this.vz>0&&(e.gear=1),this.measure(1e-4),this.wear()}basis(e,t,n){let r=Math.sin(e),i=Math.cos(e),a=1/Math.hypot(1,t),o=t*a,s=1/Math.hypot(1,n),c=n*s,{X:l,N:u,Z:d}=this;s8(d,r*a,o,i*a);let f=-r*o,p=-i*o;s8(l,i*s+f*c,a*c,-r*s+p*c),s8(u,f*s-i*c,a*s,p*s+r*c)}measure(e){let t=this.car.spec,{P:r,N:i,L:a,F:o,X:s,Z:c,h:l,sk:u,e:d,b:f}=this,p=Math.sin(this.yaw),m=Math.cos(this.yaw),h=this.vx*p+this.vz*m,g=this.vx*m-this.vz*p,_=Math.hypot(h,g);this.aim(),this.bore=this.inside(r[0]+i[0]*.5,r[1]+i[1]*.5,r[2]+i[2]*.5);let v=0,y=0,b=0,x=(2.5+_*.12)*e;s8(d,0,0,0);let S=n(_*.05,0,3)/Math.max(_,.1),C=h*S,w=g*S;for(let e=0;e<4;e++){let[s,c]=t.corner[e],f=r[0]+o[0]*s+a[0]*c,p=r[1]+o[1]*s+a[1]*c,m=r[2]+o[2]*s+a[2]*c,h=this.near(f,p,m,u),g=i8(h.n,i),S=h.d>1.6||g<.12;e||(this.kind=h.kind);let T=-.9;S&&!(h.d<0&&h.d>-3)?v++:(T=S?1.5:n(-h.d/Math.max(g,.3),-1.5,1.5),c8(d,h.n,1)),y=Math.max(y,T),b+=T/4,l[e]=n(l[e]+n(T-l[e],-x,x),-.35,.35),_>2&&(this.near(f+o[0]*C+a[0]*w,p+o[1]*C+a[1]*w,m+o[2]*C+a[2]*w,u),Math.abs(u.d)<2.5&&c8(d,u.n,1))}if(i8(d,d)>.2){o8(d),a8(i,d,f);let t=Math.sqrt(i8(f,f)),n=Math.atan2(t,i8(i,d)),r=t>1e-6?Math.min(n*(1-Math.exp(-e*22)),(7+_*.35)*e)/t:0;for(let e=0;e<3;e++)f[e]*=r;this.wp=i8(a8(f,o,d),i)/e,this.wr=i8(a8(f,a,d),i)/e;for(let e of[s,c])a8(f,e,d),c8(e,d,1);o8(c),a8(c,s,i),o8(i),a8(i,c,s),this.aim()}else this.wp=this.wr=0;return y>.22&&(c8(r,i,Math.min(y-.22,(6+_*.45)*e)),this.vn<0&&(this.vn=0)),this.lost=v>2||b<-.8?this.lost+e:0,b}kind=0;slide(t){let r=this.car,{P:a,N:o,X:s,Z:c,U:l,A:u}=this,d=o[1];this.since+=t,this.hit=this.thud=0;let f=r.spec.cg,p=Math.sin(this.yaw),m=Math.cos(this.yaw),h=l[0],g=l[1],_=l[2],v=r.spinRate*f;for(let e=0;e<3;e++)l[e]=s[e]*this.vx+c[e]*this.vz+o[e]*this.vn,a[e]+=(l[e]+(s[e]*m-c[e]*p)*v)*t;let y=this.measure(t),b=this.K.press,x=b*e(.97,.35,d),S=i*o[1]+b*2.6,C=n(400*y-40*this.vn,-S,260),w=this.wp*(this.vx*p+this.vz*m)+this.wr*(this.vx*m-this.vz*p),T=n(Math.max(x,-C-w-i*o[1]),0,b);this.vn+=C*t;let E=n(C+w+i*o[1]+T,0,60);this.load+=(E-this.load)*Math.min(1,t*24),this.press+=(T/b-this.press)*Math.min(1,t*14),this.gx=-i*s[1],this.gz=-i*c[1],this.back=r.input.boost,this.down+=(0-this.down)*Math.min(1,t*9),s8(l,s[0]*this.vx+c[0]*this.vz+o[0]*this.vn,s[1]*this.vx+c[1]*this.vz+o[1]*this.vn,s[2]*this.vx+c[2]*this.vz+o[2]*this.vn);let D=Math.min(1,t*10);u[0]+=((l[0]-h)/t-u[0])*D,u[1]+=((l[1]-g)/t-u[1])*D,u[2]+=((l[2]-_)/t-u[2])*D,this.limited&&(this.tank=Math.min(1,this.tank+t/this.K.tank[1])),this.wear(),this.lost>.06?this.leave(0,!0):o[1]>.95&&this.since>.3&&this.kind!==f8&&Math.abs(y)<.08&&Math.abs(this.vn)<1.5&&this.level()&&this.ahead()>this.steep(Math.hypot(this.vx,this.vz))+.02&&this.along()>.8&&this.settle()}along(){if(!this.bore)return 1;let e=this.P,t=this.map.find(e[0],e[2],this.sp,-1,1,e[1]-2.4),n=t.road,r=Math.hypot(this.U[0],this.U[2]);return n&&r>3?Math.abs(this.U[0]*n.tx[t.i]+this.U[2]*n.tz[t.i])/r:1}level(){let{P:e,L:t,F:n,sk:r}=this,i=this.car.spec;for(let a=0;a<4;a++){let[o,s]=i.corner[a],c=this.near(e[0]+n[0]*o+t[0]*s,e[1]+n[1]*o+t[1]*s,e[2]+n[2]*o+t[2]*s,r);if(c.n[1]<.93||c.kind===f8||c.kind===p8)return!1}return!0}wear(){let e=this.car,{P:t,U:n,N:r}=this;this.aim();let i=this.F,a=this.L,o=Math.hypot(i[0],i[2]);e.x=t[0],e.y=t[1],e.z=t[2],e.cx=t[0]-i[0]*e.spec.cg,e.cz=t[2]-i[2]*e.spec.cg,o>.12&&(e.yaw=Math.atan2(i[0],i[2])),e.vx=n[0],e.vz=n[2],this.vy=n[1],e.u=i8(n,i),e.v=i8(n,a),e.up.x=r[0],e.up.y=r[1],e.up.z=r[2];let s=this.map.sample(t[0],t[2],e.foot,t[1]-2.4);this.mode===1&&this.kind!==u8&&(s.surface=`asphalt`,s.grip=.9,s.drag=0),e.grip=Math.max(s.grip,.55),e.soft=s.surface===`water`?0:Math.min(s.drag,1.2),e.trace(),this.gap=this.mode===2?t[1]-this.floor(t[0],t[1],t[2]):0}settle(){let e=this.car,t=this.body,{P:r,N:i,U:a}=this;this.aim();let o=this.F,s=this.L,c=this.mode===2,l=Math.hypot(o[0],o[2]),u=Math.atan2(o[0],o[2]),d=o[1]/l,f=o[0]/l,p=o[2]/l,m=s[0]*p-s[2]*f,h=Math.tan(n(Math.atan2(s[1],m*l)||0,-1.2,1.2)),g=i8(a,o),_=i8(a,s),v=-i8(a,i);this.mode=0,this.since=0,this.landing=this.fall=!1,e.yaw=u,e.cx=r[0]-f*e.spec.cg,e.cz=r[2]-p*e.spec.cg,e.vx=g*f+_*p,e.vz=g*p-_*f,e.y=r[1],c&&(e.spinRate=this.turn,e.gear=1,this.thud=Math.max(0,v)),t.world(r[1],d,h,c?a[1]:0),e.settle(),this.vy=0}toggle(){if(this.mode===2)return this.landing=!(this.landing||this.fall),this.fall=!1,this.hold=this.P[1]+Math.max(0,2-this.gap),!0;if(this.limited&&this.tank<.12)return!1;let e=this.car,t=this.body;return this.mode===1?(this.leave(7,!1),!0):(this.basis(e.yaw,t.p,t.r),s8(this.P,e.x,t.y,e.z),s8(this.U,e.vx,5.5,e.vz),s8(this.W,0,0,0),this.turn=e.spinRate,this.psi=e.yaw,this.bore=this.inside(e.x,e.y+.5,e.z),this.go(!1),this.hold=this.P[1]+(this.bore?1.6:3),!0)}go(e){this.body.local(this.mode===0),this.mode=2,this.since=0,this.fall=e,this.landing=!1,this.yaw=0,this.car.contact=0}leave(e,t){let{X:n,N:r,Z:i,U:a,F:o,L:s}=this;this.aim(),l8(n,s),l8(i,o),c8(a,r,e),s8(this.W,0,0,0),c8(this.W,n,-this.wp),c8(this.W,i,this.wr),c8(this.W,r,this.car.spinRate),this.turn=0;let c=Math.hypot(o[0],o[2])<.45,l=c&&o[1]>0?-1:1,u=c?r:o;this.psi=Math.atan2(u[0]*l,u[2]*l),this.go(t),e&&(this.since=-.6),this.hold=this.P[1]+(r[1]<-.3?-1.5:1.5)}fly(r){let a=this.car,o=this.K,s=a.input,{P:c,U:l,X:u,N:d,Z:f,W:p,A:m,a:h,b:g,e:_,T:v}=this,y=n(s.throttle,0,1),b=n(s.brake,0,1),x=n(s.boost,0,1);this.since+=r,this.t+=r,this.hit=this.thud=0,this.limited&&(this.tank-=r/o.tank[0],this.tank<=0&&(this.tank=0,this.fall=!0,this.landing=!1));let S=Math.hypot(l[0],l[2]),C=Math.sqrt(i8(l,l));this.turn+=(a.wish*Math.min(1.8,27/Math.max(S,8))-this.turn)*Math.min(1,r*4.5),this.psi=t(this.psi+this.turn*r);let w=Math.sin(this.psi),T=Math.cos(this.psi),E=l[0]*w+l[2]*T,D=l[0]*T-l[2]*w,O=y*o.push+x*o.boost-o.drag*Math.abs(E)*E-.1*E-(b>0?E>.5?24*b:E>-11?8*b:0:0),k=n(-D*1.7,-20,20);this.bore=this.inside(c[0],c[1]+.4,c[2]);let A=this.floor(c[0],c[1],c[2]),j=c[1]-A,M=this.near(c[0]+d[0]*.3,c[1]+d[1]*.3,c[2]+d[2]*.3,this.sk);M.d-=.3;let N=M.n,ee=i8(d,N),P=N[1]<.8&&M.kind!==p8,te=.03+1.2*(1-n(P?d[1]:ee,-.2,1)),ne;if(this.gap=j,this.fall){let e=-Math.sqrt(30*Math.max(j-te,0))-.7;ne=l[1]<e?n((e-l[1])*14,-i,30):-i,this.rise>.3&&this.tank>.1&&(this.fall=!1,this.hold=c[1]),M.kind===p8&&j<1&&(this.fall=!1)}else{let e=.7,t=Math.max(S*e,1),r=c[0]+l[0]*e,i=c[2]+l[2]*e,a=this.bore?A:this.floor(r,c[1]+3,i),s;Math.abs(this.rise)>.05?(s=this.rise*(8+.2*S),this.hold=c[1]+l[1]*.3,this.landing=!1):s=n((this.hold-c[1])*1.7,-8,8),this.landing&&(s=-n(j-te,.8,15)),!this.landing&&this.rise>-.5&&(s=Math.max(s,(1.2-j)*2.6)),(a-A)/t<1&&(s=Math.max(s,(a+(this.landing?-.25:1.6)-c[1])/e*1.3)),j>o.high&&(s=Math.min(s,Math.max(-12,(o.high+15-j)*.4))),M.kind===p8&&(s=Math.max(s,(.7-j)*4)),ne=n((s-l[1])*5,this.rise<-.3?-27:-17,24)}h[0]=w*O+T*k,h[1]=ne,h[2]=T*O-w*k;for(let t of[0,2]){let n=c[t]<0?-1:1,r=this.map.atlas?n<0?-_4:v4:ab,i=e(r-330,r-90,c[t]*n);i&&l[t]*n>0&&(h[t]-=l[t]*i*6)}let re=-i8(l,N),ie=this.landing||this.fall||this.rise<-.3,ae=ie&&!P?e(3,.5,j):0,oe=P&&this.since>.55&&!(re>.77*C&&C>12)?e(3,1,M.d):0;oe&&(h[1]*=1-.9*oe,c8(h,N,-n((n(M.d*4,.8,7)-re)*6,-20,26)*oe)),c8(l,h,r),c8(c,l,r);let se=Math.min(1,r*10);m[0]+=(h[0]-m[0])*se,m[1]+=(h[1]-m[1])*se,m[2]+=(h[2]-m[2])*se;let ce=n(Math.atan2(l[1],Math.max(Math.abs(E),14))*.85,-.75,.75)*(this.landing||this.fall?e(.5,6,j):1)+.012*Math.sin(this.t*1.7),le=-Math.atan(this.turn*S/i)*.72+.01*Math.sin(this.t*1.3+1),ue=Math.cos(ce),de=Math.sin(ce),fe=Math.cos(le),pe=Math.sin(le);s8(v[2],w*ue,de,T*ue);let me=-w*de,he=-T*de;s8(v[0],T*fe+me*pe,ue*pe,-w*fe+he*pe),a8(v[2],v[0],v[1]),this.error(u,d,f,v,_);let ge=oe||ae;if(ge){a8(d,N,g);let e=Math.sqrt(i8(g,g)),t=e>.001?Math.atan2(e,ee)/e:0;!t&&ee<0&&l8(g,f);for(let e=0;e<3;e++)_[e]=_[e]*(1-ge)+g[e]*(t||(ee<0?Math.PI:0))*ge}let _e=oe?8+4*e(1.8,.6,M.d):this.fall?6.5:5;for(let e=0;e<3;e++)p[e]+=(_e*_e*_[e]-2*_e*p[e])*r;let ve=7/Math.max(7,Math.sqrt(i8(p,p)));for(let e=0;e<3;e++)p[e]*=ve,h[e]=p[e]*r;for(let e of[u,f])a8(h,e,g),c8(e,g,1);if(o8(f),a8(f,u,d),o8(d),a8(d,f,u),oe>.5&&Math.hypot(f[0],f[2])>.3&&(this.psi=Math.atan2(f[0],f[2])),M.d<.42&&ee>.86&&re>-.6&&(P?this.since>.55:M.kind===f8&&ie)){this.wear(),this.thud=Math.max(0,re);let e=this.thud;this.stick(),this.thud=e;return}if(!P&&M.kind!==f8&&M.kind!==p8&&j<.14&&ee>.95&&l[1]<.8&&this.since>.4&&ie){this.settle();return}(M.d<3.4||j<3.4)&&this.bounce(P&&oe>.3,r),this.back=Math.max(x,.42*y);let ye=this.fall?n((ne+i)/26,0,1):n(.3+ne/i*.42+.12*e(4,.8,j),.1,1);this.down+=(ye*(1-oe)-this.down)*Math.min(1,r*8),this.press+=(.5*oe-this.press)*Math.min(1,r*8);let be=1-Math.exp(-r*1.2);a.rpm+=(y*9e3-a.rpm)*be,a.gear=1,a.spin=a.slipF=a.slipR=0,a.spinRate=this.turn,a.wheel+=n(a.wish*.35-a.wheel,-r*1.6,r*1.6),a.contact=0,this.wear(),a.ax=i8(m,f),a.ay=i8(m,u)}error(e,t,r,i,a){let o=this.b;s8(a,0,0,0),c8(a,a8(e,i[0],o),1),c8(a,a8(t,i[1],o),1),c8(a,a8(r,i[2],o),1);let s=n((i8(e,i[0])+i8(t,i[1])+i8(r,i[2])-1)/2,-1,1),c=Math.acos(s),l=Math.sqrt(i8(a,a));if(l>.001){let e=c/l;a[0]*=e,a[1]*=e,a[2]*=e}else s<0&&(l8(a,r),a[0]*=Math.PI,a[1]*=Math.PI,a[2]*=Math.PI)}bounce(e,t){let{P:n,U:r,X:i,N:a,Z:o,s2:s}=this,c=.02,l=0,u=0,d=0,f=0,p=0,m=0,h=u8;for(let[e,t,r]of S8){let g=n[0]+i[0]*e+a[0]*t+o[0]*r,_=n[1]+i[1]*e+a[1]*t+o[1]*r,v=n[2]+i[2]*e+a[2]*t+o[2]*r,y=this.near(g,_,v,s);-y.d>c&&(c=-y.d,l=y.n[0],u=y.n[1],d=y.n[2],f=g,p=_,m=v,h=y.kind)}if(!l&&!u&&!d)return;let g=Math.min(c,(9+Math.sqrt(i8(r,r))*.7)*t),_=r[0]*l+r[1]*u+r[2]*d;if(n[0]+=l*g,n[1]+=u*g,n[2]+=d*g,_>=0)return;if(e){r[0]-=l*_,r[1]-=u*_,r[2]-=d*_;return}let v=-_*1.15,y=r[0]-l*_,b=r[1]-u*_,x=r[2]-d*_,S=Math.hypot(y,b,x),C=S>.1?Math.min(1,.35*-_/S):0;if(r[0]+=l*v-y*C,r[1]+=u*v-b*C,r[2]+=d*v-x*C,-_>.6){this.hit=-_;let e=this.at;e.x=f,e.y=p,e.z=m,e.nx=l,e.nz=d,e.kind=h===u8?`rock`:h===p8?`wood`:`wall`}}nudge(e,t,n,r,i){let{P:a,U:o,X:s,Z:c}=this;if(this.mode===2)a[0]+=e,a[2]+=t,o[0]+=n,o[2]+=r,this.turn+=i*.5;else{let o=e*s[0]+t*s[2],l=e*c[0]+t*c[2];c8(a,s,o),c8(a,c,l),this.vx+=n*s[0]+r*s[2],this.vz+=n*c[0]+r*c[2],this.car.spinRate+=i}this.car.x=a[0],this.car.z=a[2],this.car.vx+=n,this.car.vz+=r}dodge=0;brushed=!1;weave(e,t){let{P:n,N:r,F:i,L:a,U:o}=this,s=this.car.spec,c=i8(o,i),l=c<0?-1:1,u=Math.abs(c),d=Math.min(u*.3,18),f=4+u*.3,p=0,m=0,h=0,g=0,_=0,v=!1;if(r[1]>.15&&this.kind===u8)for(let t=0;t<=d+3;t+=6)e(n[0]+i[0]*t*l,n[2]+i[2]*t*l,(e,t,o,c)=>{let y=e-n[0],b=t-n[2],x=-(r[0]*y+r[2]*b)/r[1],S=(y*i[0]+x*i[1]+b*i[2]-s.mid)*l,C=y*a[0]+x*a[1]+b*a[2],w=s.halfWidth+o+.12-Math.abs(C),T=S-s.halfLength-o;if(w<=0||T>d||S<-s.halfLength-o)return;let E=Math.min(w/Math.max(T/Math.max(u,1),.06),f);C>0||Math.abs(C)<.15&&this.car.wish<=0?m=Math.max(m,E):p=Math.max(p,E),T<0&&w-.12>h&&(h=w-.12,g=e,_=t,v=c)});if(this.dodge+=(p-m-this.dodge)*Math.min(1,t*(p||m?16:7)),Math.abs(this.dodge)>.01&&c8(n,a,this.dodge*t),h>.05){let e=1-Math.min(h,.6)*.9*t;if(this.vx*=e,this.vz*=e,!this.brushed&&u>4){this.hit=Math.min(.7+u*.05,3);let e=this.at;e.x=g,e.y=n[1]+.5,e.z=_;let t=Math.hypot(n[0]-g,n[2]-_)||1;e.nx=(n[0]-g)/t,e.nz=(n[2]-_)/t,e.kind=v?`rock`:`tree`}this.brushed=!0}else this.brushed=!1}save(e,t){e[t]=this.back,e[t+1]=this.down,e[t+2]=this.press,e[t+3]=this.vy,e[t+4]=+!!this.landing}play(e,t,n){if(this.mode=n.free,this.back=e[t],this.down=e[t+1],this.press=e[t+2],this.vy=e[t+3],this.landing=e[t+4]>.5,this.gap=0,this.mode===0){this.bore=!1;return}let[r,i,a,o]=n.q,{X:s,N:c,Z:l,P:u}=this;s8(s,1-2*(i*i+a*a),2*(r*i+a*o),2*(r*a-i*o)),s8(c,2*(r*i-a*o),1-2*(r*r+a*a),2*(i*a+r*o)),s8(l,2*(r*a+i*o),2*(i*a-r*o),1-2*(r*r+i*i)),s8(u,n.x,n.y,n.z),s8(this.U,this.car.vx,this.vy,this.car.vz),this.yaw=0,this.aim(),this.bore=this.inside(u[0]+c[0]*.5,u[1]+c[1]*.5,u[2]+c[2]*.5),this.mode===1&&(this.kind=this.near(u[0],u[1],u[2],this.sk).kind),this.wear()}q0=[0,0,0];q1=[0,0,0];q2=[0,0,0];pose(e,t,r,i){let{q0:a,q1:o,q2:s}=this;if(i.free=this.mode,this.mode===0){this.hull(i.yaw,t,r,null),w8(a,o,s,i.q);return}this.aim(),this.hull(0,t,r,this);let c=this.P,l=this.N;i.x=c[0]+l[0]*e,i.y=c[1]+l[1]*e,i.z=c[2]+l[2]*e,w8(a,o,s,i.q);let u=Math.hypot(s[0],s[2]);u>.12&&(i.yaw=Math.atan2(s[0],s[2]),i.pitch=n(s[1]/u,-3,3)),i.roll=n(a[1]/Math.max(Math.abs(o[1]),.3),-3,3)}hull(e,t,n,r){let i=Math.sin(e),a=Math.cos(e),o=1/Math.hypot(1,t),s=t*o,c=1/Math.hypot(1,n),l=n*c,{q0:u,q1:d,q2:f}=this,p=-i*s,m=-a*s;if(s8(f,i*o,s,a*o),s8(u,a*c+p*l,o*l,-i*c+m*l),s8(d,p*c-a*l,o*c,m*c+i*l),r)for(let e of[u,d,f]){let[t,n,i]=e;for(let a=0;a<3;a++)e[a]=r.L[a]*t+r.N[a]*n+r.F[a]*i}}};function w8(e,t,n,r){let i=e[0]+t[1]+n[2],a,o,s,c;if(i>0){let r=Math.sqrt(i+1)*2;c=r/4,a=(t[2]-n[1])/r,o=(n[0]-e[2])/r,s=(e[1]-t[0])/r}else if(e[0]>t[1]&&e[0]>n[2]){let r=Math.sqrt(1+e[0]-t[1]-n[2])*2;c=(t[2]-n[1])/r,a=r/4,o=(t[0]+e[1])/r,s=(n[0]+e[2])/r}else if(t[1]>n[2]){let r=Math.sqrt(1+t[1]-e[0]-n[2])*2;c=(n[0]-e[2])/r,a=(t[0]+e[1])/r,o=r/4,s=(n[1]+t[2])/r}else{let r=Math.sqrt(1+n[2]-e[0]-t[1])*2;c=(e[1]-t[0])/r,a=(n[0]+e[2])/r,o=(n[1]+t[2])/r,s=r/4}r[0]=a,r[1]=o,r[2]=s,r[3]=c}function T8(e,t,n,r){let i=e[0]*t[0]+e[1]*t[1]+e[2]*t[2]+e[3]*t[3]<0?-1:1,a=0;for(let o=0;o<4;o++)r[o]=e[o]+(t[o]*i-e[o])*n,a+=r[o]*r[o];a=1/(Math.sqrt(a)||1);for(let e=0;e<4;e++)r[e]*=a;return r}var E8=matchMedia(`(hover: none) and (pointer: coarse)`).matches,ex={auto:`<circle cx="12" cy="12" r="8.5"/><path d="M4 12h5M15 12h5M12 15v5"/><circle cx="12" cy="12" r="2.6"/>`,radio:`<path d="M9 17V5l10-2v12"/><circle cx="6.5" cy="17" r="2.6"/><circle cx="16.5" cy="15" r="2.6"/>`,map:`<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>`,view:`<path d="M3 8h12v9H3zM15 11l6-3v9l-6-3z"/>`,back:`<path d="M5 9h9a5 5 0 0 1 0 10H8M9 5L5 9l4 4"/>`,stop:`<path d="M8 5v14M16 5v14"/>`,prev:`<path d="M12 6l-7 6 7 6zM20 6l-7 6 7 6z"/>`,next:`<path d="M12 6l7 6-7 6zM4 6l7 6-7 6z"/>`,slow:`<path d="M12 4a8 8 0 1 0 8 8M12 8v4l3 2"/>`,exit:`<path d="M6 6l12 12M18 6L6 18"/>`},tx=(e,t,n)=>`<button data-code="${e}" aria-label="${n}"><svg viewBox="0 0 24 24">${ex[t]}</svg><i>${n}</i></button>`,nx=class{K;el;stick=0;held=new Map;at=new Map;wheel;knob;pedals;mode=``;constructor(e,t){this.K=t,this.el=document.createElement(`div`),this.el.className=`touch`,this.el.innerHTML=`
      <div class="wheel"><svg viewBox="0 0 24 24"><path d="M15 5l-8 7 8 7z"/></svg><u><i></i></u><svg viewBox="0 0 24 24"><path d="M9 5l8 7-8 7z"/></svg></div>
      <div class="pedals"><b data-p="down">아래로</b><b class="hop">뜨기</b><b data-p="hand">핸드<br>브레이크</b><b data-p="boost">부스터</b><b data-p="brake">브레이크<br>후진</b><b data-p="gas">가속</b></div>
      <nav class="tools">${tx(`KeyT`,`auto`,`자동 주행`)}${tx(`KeyN`,`radio`,`라디오`)}${tx(`KeyM`,`map`,`지도`)}${tx(`KeyC`,`view`,`시점`)}${tx(`KeyR`,`back`,`복귀`)}${tx(`Escape`,`stop`,`멈춤`)}</nav>
      <nav class="reel">${tx(`ArrowLeft`,`prev`,`5초 뒤로`)}${tx(`Space`,`stop`,`멈춤`)}${tx(`ArrowRight`,`next`,`5초 앞으로`)}${tx(`KeyC`,`view`,`카메라`)}${tx(`KeyF`,`slow`,`느리게`)}${tx(`Escape`,`exit`,`끝내기`)}</nav>
      <div class="upright"><svg viewBox="0 0 48 48"><path d="M16 6h16v28H16zM6 40a20 20 0 0 0 36 0M42 40v-7M42 40h-7"/></svg><p>휴대폰을 가로로 돌려 주세요</p></div>`,e.append(this.el),this.wheel=this.el.querySelector(`.wheel`),this.knob=this.el.querySelector(`.wheel u i`),this.pedals=[...this.el.querySelectorAll(`[data-p]`)].map(e=>({name:e.dataset.p,el:e,on:!1}));let n=e=>{let t=e.target;return t.closest(`.wheel`)?`steer`:t.closest(`.pedals`)?this.under(e.clientX,e.clientY):void 0};this.el.addEventListener(`pointerdown`,e=>{if(e.target.closest(`.hop`)){e.preventDefault(),dispatchEvent(new KeyboardEvent(`keydown`,{code:`KeyF`,cancelable:!0}));return}let t=n(e);t!==void 0&&(e.preventDefault(),e.target.releasePointerCapture?.(e.pointerId),this.held.set(e.pointerId,t),this.at.set(e.pointerId,[e.clientX,e.clientY]),this.read())}),addEventListener(`pointermove`,e=>{this.held.has(e.pointerId)&&(this.at.set(e.pointerId,[e.clientX,e.clientY]),this.held.get(e.pointerId)!==`steer`&&this.held.set(e.pointerId,this.under(e.clientX,e.clientY)),this.read())},{passive:!0});for(let e of[`pointerup`,`pointercancel`])addEventListener(e,e=>{this.held.delete(e.pointerId)&&(this.at.delete(e.pointerId),this.read())});this.el.addEventListener(`click`,e=>{let t=e.target.closest(`[data-code]`)?.dataset.code;t&&dispatchEvent(new KeyboardEvent(`keydown`,{code:t,cancelable:!0}))});for(let e of[`touchstart`,`touchmove`,`contextmenu`,`gesturestart`,`dblclick`])this.el.addEventListener(e,e=>{e.target.closest(`button`)||e.preventDefault()},{passive:!1});addEventListener(`click`,()=>{let e=document.documentElement;!document.fullscreenElement&&e.requestFullscreen&&e.requestFullscreen({navigationUI:`hide`}).then(()=>screen.orientation.lock?.(`landscape`)).catch(()=>void 0)},{once:!0}),document.addEventListener(`visibilitychange`,()=>this.drop())}under(e,t){let n=null,r=26;for(let i of this.pedals){let a=i.el.getBoundingClientRect();if(!a.width)continue;let o=Math.hypot(Math.max(a.left-e,0,e-a.right),Math.max(a.top-t,0,t-a.bottom));o<r&&(r=o,n=i.name)}return n}read(){let e=0,t=!1;for(let[n,r]of this.held)if(r===`steer`){let r=this.wheel.getBoundingClientRect(),i=Math.max(-1,Math.min(1,(this.at.get(n)[0]-r.left-r.width/2)/(r.width*.36)));e=Math.abs(i)<.06?0:Math.sign(i)*((Math.abs(i)-.06)/.94)**1.25,t=!0,this.knob.style.transform=`translateX(${(i*100).toFixed(1)}%)`}t||(this.knob.style.transform=``),this.wheel.classList.toggle(`on`,t),this.stick=-e;for(let e of this.pedals){let t=!1;for(let n of this.held.values())n===e.name&&(t=!0);t!==e.on&&(e.on=t,e.el.classList.toggle(`on`,t),this.K[e.name]=t)}}lifted=-1;fly(e){let t=e?e.mode===0?1:e.mode===1?2:e.landing||e.fall?4:3:0;t!==this.lifted&&(this.lifted=t,this.el.classList.toggle(`lift`,t>0),this.el.classList.toggle(`sky`,e?.mode===2),this.el.querySelector(`.hop`).textContent=[``,`뜨기`,`벽 차기`,`내려앉기`,`다시 뜨기`][t],this.el.querySelector(`[data-p=hand]`).innerHTML=e?.mode===2?`위로`:`핸드<br>브레이크`,e?.mode!==2&&(this.K.down=!1))}drop(){this.held.clear(),this.at.clear(),this.read()}apply(e){e!==this.mode&&(this.mode=e,this.el.dataset.page=e,e!==`drive`&&this.drop()),(this.stick||this.wheel.classList.contains(`on`))&&(this.K.stick=this.stick)}},rx=e=>({near:38,mid:122,far:1e3,low:94,bush:165,slack:4,step:1,tile:128,thin:[470,330,50],sow:1,cast:62,lite:!1,more:1,...e}),ix=[{name:`매우 낮음`,note:`오래된 휴대폰용`,px:.55,msaa:0,thin:!0,blur:0,bloom:0,mirror:3,copy:4,ao:0,live:!1,aniso:1,lean:!0,waves:5,car:`car_lite`,seat:`cockpit_mini`,plain:!0,props:`props_lite`,fine:!1,cars:.5,shadow:0,sun:60,rain:.4,land:.45,road:.3,reach:.5,forest:rx({near:3,mid:26,far:620,low:20,bush:34,slack:2.4,step:.35,tile:64,thin:[80,70,30],sow:.3,cast:14,lite:!0})},{name:`낮음`,note:`휴대폰의 기본`,px:.68,msaa:2,thin:!0,blur:6,bloom:1,mirror:4,copy:4,ao:0,live:!1,aniso:2,lean:!0,waves:7,car:`car_lite`,seat:`cockpit_mini`,plain:!0,props:`props_lite`,fine:!1,cars:.7,shadow:1024,sun:60,rain:.6,land:.6,road:.4,reach:.65,forest:rx({near:5,mid:34,far:720,low:28,bush:44,slack:2.4,step:.35,tile:64,thin:[95,80,35],sow:.34,cast:18,lite:!0})},{name:`보통`,note:`최신 휴대폰, 내장 그래픽`,px:.82,msaa:2,thin:!0,blur:10,bloom:2,mirror:6,copy:4,ao:0,live:!1,aniso:3,lean:!1,waves:9,car:`car_mid`,seat:`cockpit_lite`,plain:!0,props:`props_lite`,fine:!1,cars:1,shadow:1536,sun:70,rain:1,land:.8,road:.7,reach:.8,forest:rx({near:8,mid:48,far:1e3,low:38,bush:60,slack:2.4,step:.35,tile:64,thin:[160,120,40],sow:.45,cast:22,lite:!0})},{name:`높음`,note:`컴퓨터의 기본`,px:1,msaa:4,thin:!1,blur:14,bloom:2,mirror:9,copy:4,ao:0,live:!1,aniso:8,lean:!1,waves:15,car:`car_lod0`,seat:`cockpit`,plain:!1,props:`props`,fine:!0,cars:1.5,shadow:3072,sun:70,rain:1,land:1,road:1,reach:1,forest:rx({})},{name:`매우 높음`,note:`숲이 더 멀리까지`,px:1.15,msaa:4,thin:!1,blur:18,bloom:2,mirror:12,copy:3,ao:2,live:!1,aniso:16,lean:!1,waves:15,car:`car_lod0`,seat:`cockpit`,plain:!1,props:`props`,fine:!0,cars:2,shadow:4096,sun:80,rain:1.25,land:1.4,road:1.35,reach:1.35,forest:rx({near:50,mid:160,far:1250,low:118,bush:210,slack:4.5,tile:160,thin:[650,330,60],sow:1.1,cast:78,more:1.7})},{name:`울트라`,note:`차에 주변이 비침, 고성능 그래픽 카드용`,px:1.2,msaa:4,thin:!1,blur:26,bloom:2,mirror:18,copy:2,ao:4,live:!0,soft:18,shaft:28,bounce:18,rich:1,aniso:16,lean:!1,waves:15,car:`car_lod0`,seat:`cockpit`,plain:!1,props:`props`,fine:!0,cars:3.2,shadow:6144,sun:100,rain:1.6,land:2,road:1.9,reach:1.8,forest:rx({near:62,mid:182,far:1700,low:142,bush:228,slack:5,tile:256,thin:[1100,400,80],sow:1.25,cast:105,more:2.6})}],ax=`capeline.quality`,ox=e=>e!==null&&ix[+e]?+e:-1,sx=new URLSearchParams(typeof location>`u`?``:location.search),cx=null;try{cx=localStorage.getItem(ax)}catch{}var lx=E8?1:3,ux=`capeline.opening`,dx=!1;if(!sx.has(`test`))try{let e=+(localStorage.getItem(ux)??0);e>=2&&ox(cx)>lx&&(dx=!0,cx=null,localStorage.removeItem(ax)),localStorage.setItem(ux,String(dx?0:e+1))}catch{}var fx=dx,px=()=>{try{localStorage.removeItem(ux)}catch{}},mx=[ox(sx.get(`quality`)),sx.has(`test`)?-1:ox(cx),lx].find(e=>e>=0),X=ix[mx];if(sx.has(`test`))for(let e of(sx.get(`set`)??``).split(`,`)){let[t,n]=e.split(`:`),[r,i]=t.split(`.`);n&&((i?X[r]:X)[i??r]=+n)}ox(cx);var hx=e=>{try{return localStorage.setItem(ax,String(e)),localStorage.getItem(ax)===String(e)}catch{return!1}},gx=[[`가깝게`,.5],[`보통`,1],[`멀리`,1.6],[`아주 멀리`,2.5],[`끝까지`,4]],_x=`capeline.span`,vx={i:(()=>{let e=sx.get(`span`);if(e===null&&!sx.has(`test`))try{e=localStorage.getItem(_x)}catch{}return e!==null&&gx[+e]?+e:1})()},yx=e=>{vx.i=e;try{localStorage.setItem(_x,String(e))}catch{}},bx=X.msaa?`.02`:`.5`,xx=6144,Sx=1536,Cx=12,wx={was:{value:null},now:{value:null},turn:{value:1},age:{value:new G}},Tx=[.0045,.0015],Ex=`
uniform sampler2D skyWas, skyNow; uniform float skyTurn; uniform vec4 skyAge;
vec2 skyAt(vec3 n, vec2 w){ float y = max(n.y, 0.); n = normalize(vec3(n.x + w.x*y, y, n.z + w.y*y)); return vec2(atan(n.x, n.z)*.15915494 + .5, sqrt(n.y)); }
vec3 skyRich(vec3 n){ float el = n.y, s = max(dot(n, sun), 0.); vec4 c = mix(textureLod(skyWas, skyAt(n, skyAge.xy), 0.), textureLod(skyNow, skyAt(n, skyAge.zw), 0.), skyTurn);
  vec3 b = mix(vec3(.60,.72,.83), vec3(.075,.200,.460), pow(smoothstep(-.02,.72,el), .46)); b += vec3(1.,.86,.64)*(.16*pow(s, 7.) + .55*pow(s, 60.) + 11.*smoothstep(.99955,.99985, s))*wx.w;
  return mix((b*c.a + c.rgb)*wx.y, fogC*(.98 + .30*s) + vec3(.22,.11,.035)*pow(s, 6.)*wx.z, smoothstep(.045, -.012, el)); }`,e5=()=>`varying vec2 u; uniform vec3 sun, fogC; uniform vec4 wx; uniform float time, seed;${l5}
float h3(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y)*p.z); }
vec3 h33(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx)*p.zyx); }
float n3(vec3 p){ vec3 i = floor(p), f = p - i; f = f*f*(3. - 2.*f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
/** 몽글몽글한 덩이: 가장 가까운 씨까지의 거리를 뒤집은 것 */
float puff(vec3 p){ vec3 i = floor(p), f = p - i; float m = 1.; for (int z = -1; z < 2; z++) for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec3 g = vec3(float(x), float(y), float(z)), r = g + h33(i + g) - f; m = min(m, dot(r, r)); } return 1. - sqrt(m); }
float fold(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 6; i++) { s += n2(p)*a; p = mat2(1.62,1.18,-1.18,1.62)*p + 3.1; a *= .52; } return s; }
const float LOW = 1.35, TOP = 3.0, ROUNDK = 1./12742.;
/** 큰 자리: 어디에 구름이 있고 얼마나 높이 솟는가 */
float place(vec2 p){ p += (vec2(n2(p*.9 + 41.), n2(p*.9 + 77.)) - .5)*.9; vec2 r = mat2(.80,.60,-.60,.80)*p, k = mat2(.36,.93,-.93,.36)*p; return n2(p*.34 + 3.7)*.42 + n2(r*.83 + 9.1)*.36 + n2(k*2.1 + 1.3)*.22; }
float body(vec3 p, float h, bool fine){ h -= (n2(p.xz*2.7 + 5.)*.55 + n2(p.zx*6.9 + 2.)*.30 + n2(p.xz*17.)*.15 - .38)*.13; if (h <= 0.) return 0.; float c = place(p.xz), top = smoothstep(.52, .80, c); if (top <= 0.) return 0.;
  top = sqrt(top); float d = smoothstep(.0, .09, h)*smoothstep(top*.92 + .08, top*.30, h)*smoothstep(.10, .55, top); if (d <= .02) return 0.;
  p += (vec3(n3(p*3.1), n3(p*3.1 + 19.), n3(p*3.1 + 37.)) - .5)*.16; float w = puff(p*vec3(2.1,2.5,2.1))*.52 + puff(p*vec3(5.1,5.6,5.1) + 4.7)*.48, x = (1. - w)*1.02; d = (d*1.12 - x)/max(1.12 - x, .05)*1.6; if (d <= 0. || !fine) return max(d, 0.);
  float e = puff(p*11.7 + 1.9)*.50 + puff(p*25. + 7.)*.31 + n3(p*61.)*.19; return clamp((d - (1. - e)*mix(.74, .82, smoothstep(.0,.25,h)))*2.1, 0., 1.); }
float hg(float c, float g){ return (1. - g*g)/pow(1. + g*g - 2.*g*c, 1.5); }
void main(){ float a = (u.x - .5)*6.2831853, y = u.y*u.y, r = sqrt(max(1. - y*y, 0.)); vec3 n = vec3(sin(a)*r, y, cos(a)*r); float s = dot(n, sun), T = 1.; vec3 acc = vec3(0.);
  float j = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); vec2 wind = time*vec2(${Tx});
  if (wx.x < .995) { float cc = (1. - y*y)*ROUNDK*2., t0 = 2.*LOW/(y + sqrt(y*y + 2.*LOW*cc)), t1 = 2.*TOP/(y + sqrt(y*y + 2.*TOP*cc)); t1 = min(t1, t0 + 14.); float dt = min((t1 - t0)/64., .10), far = exp(-t0/34.), day = wx.w; vec3 gold = mix(vec3(.62,.64,.68), vec3(1.42,1.29,1.12), day);
    // 구름은 빛을 여러 번 튕긴다. 세 번까지 헤아린다: 튕길수록 덜 줄고 사방으로 퍼진다
    vec3 ph = vec3(mix(hg(s, .72), hg(s, -.25), .55), mix(hg(s, .36), hg(s, -.12), .55), 1.);
    // 빈 데서는 성큼 걷고, 덩이에 닿으면 한 걸음 물러나 촘촘히 걷는다
    float t = t0 + j*dt, near = max(.011, t0*.0034); int idle = 0; bool slow = false; if (far > .02) for (int i = 0; i < 340; i++) { if (t > t1) break; float dl = slow ? min(near*(1. + 5.*(1. - T)), dt) : dt; vec3 p = n*t; p.y += t*t*(1. - y*y)*ROUNDK; float h = (p.y - LOW)/(TOP - LOW); p.xz += wind + 21.; float d = body(p, h, slow);
      if (!slow) { if (d > 0.) { slow = true; idle = 0; t = max(t - dt, t0) + near*j; } else t += dt; continue; } t += dl; if (d <= 0.) { if (++idle > int(dt*1.5/near) + 2) slow = false; continue; } idle = 0;
      float o = 0., g = .024, far2 = 0., jl = fract(j + float(i)*.618034); for (int k = 0; k < 7; k++) { vec3 q = p + sun*(far2 + g*(.15 + .85*fract(jl + float(k)*.381966))); o += body(q, (q.y - LOW)/(TOP - LOW), k < 3)*g; far2 += g; g *= 1.66; }
      float ex = d*42.*dl, stay = exp(-ex); o *= 21.; vec3 lit = gold*(exp(-o)*ph.x*.72 + exp(-o*.42)*ph.y*.46 + exp(-o*.14)*.24); lit *= 1. - .50*exp(-d*5.)*smoothstep(.6, -.4, s);
      vec3 sky = mix(vec3(.225,.272,.335), vec3(.43,.52,.64), smoothstep(.0, .62, h))*(.72 + .28*exp(-o*.10)); acc += (lit + sky)*(T*(1. - stay)); T *= stay; if (T < .02) { T = 0.; break; } }
    vec3 mist = mix(vec3(.60,.72,.83), vec3(.075,.200,.460), pow(smoothstep(-.02,.72,y), .46)); acc = mix(mist*(1. - T), acc, far);
    // 높은 새털구름
    vec2 q2 = n.xz/(y + .16); q2 = mat2(.82,.57,-.57,.82)*q2 + time*vec2(.0016,.0006); float thin = fold(vec2(q2.x*.55, q2.y*2.1) + fold(q2*.7)*1.3 + 17.), veil = smoothstep(.47,.80, thin)*.52*smoothstep(.03,.26,y); acc += vec3(.93,.95,.97)*(1. + .7*pow(max(s, 0.), 8.)*day)*veil*T; T *= 1. - veil; }
  if (wx.x > .02) { float el = y, az = max(dot(normalize(n.xz + 1e-5), normalize(sun.xz)), 0.), sp = max(s, 0.); vec2 q = n.xz/(abs(el) + .20) + time*vec2(.0035,.0012), w = vec2(n2(q*.9 + 1.7), n2(q*.9 + 8.3)) - .5; vec2 w2 = vec2(fold(q*1.7 + w*2. + 3.), fold(q*1.7 - w*2. + 19.)) - .5; float c = fold(q*1.05 + 5. + w*.9 + w2*.35), c2 = fold(q*3.1 + w*1.6 + w2*1.1 + 11.), low = fold(q*2.1 + w2*.8 + time*vec2(.010,.004) + 31.); c = c*.70 + c2*.30;
    vec3 k = mix(vec3(.245,.280,.322), vec3(.75,.785,.82), smoothstep(.33,.64, c)); k *= .80 + .40*smoothstep(.33,.64, c2); k = mix(k, k*vec3(.62,.655,.71), smoothstep(.49,.65, low)*.80*smoothstep(.03,.22, el)); k = mix(k, vec3(.44,.475,.505), smoothstep(.26, .015, el));
    float gap = smoothstep(.17,.02, el + .10*(fold(vec2(a*3.1, el*22. + 2.)) - .5)), band = gap*smoothstep(.45,.97, az); k = mix(k, vec3(1.02,.66,.36)*(.55 + .75*pow(sp, 5.)), band*.80*wx.z); k += vec3(.34,.155,.045)*(.35*pow(sp, 5.) + .8*pow(sp, 40.))*wx.z; acc = mix(acc, k, wx.x); T *= 1. - wx.x; }
  gl_FragColor = vec4(acc, T); }`,t5=class{r;rt=[0,1,2].map(()=>new hr(xx,Sx,{type:w,depthBuffer:!1,minFilter:m,magFilter:m,wrapS:c}));scene=new na;cam=new vh(-1,1,1,-1,0,1);at=0;made=0;wx=new Float32Array(4);rush=1;clock={value:0};sun={value:new U};parts=576;constructor(e){this.r=e;let t=new sc(new es().setAttribute(`position`,new po([-1,-1,0,3,-1,0,-1,3,0],3)),new fp({depthTest:!1,depthWrite:!1,toneMapped:!1,blending:0,uniforms:{sun:this.sun,fogC:i5.fogC,wx:{value:this.wx},time:this.clock,seed:{value:0}},vertexShader:`varying vec2 u; void main(){ u = position.xy*.5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`,fragmentShader:e5()}));t.frustumCulled=!1,this.scene.add(t)}far(){let e=0;for(let t of[0,2,3])e=Math.max(e,Math.abs(i5.wx[t]-this.wx[t]));return e}step(e=!1,t=!1){let n=!wx.now.value,r=this.far();t&&(this.at=0),this.at===0?this.begin():e&&r>.15&&this.at<this.parts*.6&&(this.at=0,this.begin()),this.rush=this.at?this.rush:e&&r>.02?16:r>.02?5:1;let i=n||t?this.parts:this.rush;for(let e=0;e<i&&this.at<this.parts;e++)this.strip(this.at++);if(this.drift(),this.at<this.parts){wx.turn.value=Math.min(1,wx.turn.value+this.pace);return}let a=this.rt[this.made].texture;wx.was.value=n||t?a:wx.now.value,wx.now.value=a,this.born=[n||t?this.clock.value:this.born[1],this.clock.value],this.drift(),wx.turn.value=0,this.made=this.rt.findIndex(e=>e.texture!==wx.was.value&&e.texture!==wx.now.value),this.at=0,this.pace=this.rush>10?1/24:this.rush/(this.parts-8)}pace=1;born=[0,0];drift(){let e=i5.time.value,[t,n]=this.born.map(t=>(e-t)/2);wx.age.value.set(Tx[0]*t,Tx[1]*t,Tx[0]*n,Tx[1]*n)}begin(){this.wx.set(i5.wx),this.clock.value=i5.time.value,this.sun.value.copy(i5.sun.value)}strip(e){e=e*205%this.parts;let t=this.parts/Cx,n=this.rt[this.made],r=this.r.getRenderTarget(),i=this.r.autoClear;n.scissorTest=!0,n.scissor.set(e%t*xx/t|0,Math.floor(e/t)*Sx/Cx,Math.ceil(xx/t),Sx/Cx),this.r.autoClear=!1,this.r.setRenderTarget(n),this.r.render(this.scene,this.cam),this.r.autoClear=i,this.r.setRenderTarget(r)}},n5=new U(.955,.07,-.29).normalize(),r5=new q(.318,.345,.36),i5={sunV:new Float32Array([1,0,0]),wx:new Float32Array([1,1,1,0]),upV:new Float32Array([0,1,0]),time:{value:0},sun:{value:n5},fogC:{value:r5},glow:{value:1},fog:null},a5={value:new U},o5={value:new U},s5={value:null},c5={value:0};for(let e of[`physical`,`standard`,`basic`,`lambert`,`phong`,`points`,`sprite`,`dashed`]){let t=o_[e];t&&(t.uniforms.sunV={value:i5.sunV},t.uniforms.upV={value:i5.upV},t.uniforms.wx={value:i5.wx})}J.fog_pars_vertex=`#ifdef USE_FOG
 varying float vFogDepth; varying vec3 vFogV;
#endif`,J.fog_vertex=`#ifdef USE_FOG
 vFogDepth = length(mvPosition.xyz); vFogV = mvPosition.xyz;
#endif`,J.fog_pars_fragment=`#ifdef USE_FOG
 uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogV; uniform vec3 sunV, upV; uniform vec4 wx; uniform float fogDensity;
 vec3 fogTint(){ float s = max(dot(normalize(vFogV), sunV), 0.); float up = dot(normalize(vFogV), upV), lo = smoothstep(.20, .0, up); return mix(fogColor*(.94 + .20*s*lo), fogColor*1.25, smoothstep(.02,.30, up)*.55) + vec3(.20,.098,.030)*(.30*s*s*s + .75*pow(s, 14.))*lo*wx.z + vec3(.16,.13,.09)*pow(s, 5.)*wx.w; }
#endif`,J.fog_fragment=`#ifdef USE_FOG
 { float fd = fogDensity*vFogDepth, fa = 1. - exp(-fd*fd);${X.rich?` fa = mix(fa, min(fa, (1. - exp(-fd*.62))*.97), wx.w);`:``} gl_FragColor.rgb = mix(gl_FragColor.rgb, fogTint(), fa); gl_FragColor.rgb = abs(gl_FragColor.r) + abs(gl_FragColor.g) + abs(gl_FragColor.b) < 1e9 ? gl_FragColor.rgb : fogColor; }
#endif`;var l5=`
float h2(vec2 p){ p = fract(p*vec2(.1031,.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y)*p.y*91.7); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
float fb(vec2 p){ return n2(p)*.5 + n2(p*2.13 + 7.)*.27 + n2(p*4.37 + 3.)*.15 + n2(p*9.1)*.08; }`,u5=`
float cloudy(vec2 w, float t){ vec2 p = w/640. + t*vec2(.0105,.0036); float c = n2(p + 3.7)*.60 + n2(p*2.37 + 9.1)*.28 + n2(p*5.3)*.12; return mix(1., .26, smoothstep(.50,.62, c)); }`,d5=`
vec3 skyColor(vec3 n){ float el = n.y, s = max(dot(n, sun), 0.), az = max(dot(normalize(n.xz + 1e-5), normalize(sun.xz)), 0.); vec2 q = n.xz/(abs(el) + .20) + time*vec2(.0035,.0012);
  float c = fb(q*1.15 + 5.)*.62 + fb(q*2.9)*.38; vec3 k = mix(vec3(.30,.335,.375), vec3(.70,.735,.775), smoothstep(.30,.70,c)); k = mix(k, vec3(.44,.475,.505), smoothstep(.30, .02, el));      // 두꺼운 비구름, 지평선 쪽은 흐려 뭉개진다
  float gap = smoothstep(.17,.02, el + .10*(fb(vec2(atan(n.x, n.z)*3.1, el*22. + 2.)) - .5)), band = gap*smoothstep(.45,.97, az); k = mix(k, vec3(1.02,.66,.36)*(.55 + .75*pow(s, 5.)), band*.80*wx.z);        // 구름 밑 틈
  k += vec3(.34,.155,.045)*(.35*pow(s, 5.) + .8*pow(s, 40.))*wx.z;
  if (wx.x < .995) { vec3 b = mix(vec3(.60,.72,.82), vec3(.120,.255,.500), pow(smoothstep(-.02,.70,el), .55)); float puff = smoothstep(.50,.70,c)*smoothstep(.015,.14,el), lit = smoothstep(.50,.86,c); b = mix(b, mix(vec3(.90,.905,.90), vec3(.66,.69,.73), lit*.8), puff*.88); b += vec3(1.,.86,.64)*(.16*pow(s, 7.) + .55*pow(s, 60.) + 9.*smoothstep(.99955,.99985,s)*(1. - puff))*wx.w; k = mix(b, k, wx.x); }      // 갠 하늘: 아래로 갈수록 뿌옇고, 뭉게구름이 떠간다
  return mix(k*wx.y, fogC*(.98 + .30*s) + vec3(.22,.11,.035)*pow(s, 6.)*wx.z, smoothstep(.045, -.012, el)); }`,f5=class{mesh;fog=new ta(0,.0018);constructor(){this.fog.color.copy(r5);let e=new fp({side:1,depthWrite:!1,fog:!1,uniforms:{sun:i5.sun,fogC:i5.fogC,time:i5.time,wx:{value:i5.wx},skyWas:wx.was,skyNow:wx.now,skyTurn:wx.turn,skyAge:wx.age},vertexShader:`varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position = p.xyww; }`,fragmentShader:`varying vec3 d; uniform vec3 sun, fogC; uniform vec4 wx; uniform float time;${l5}${d5}${X.rich?Ex:``}
void main(){ gl_FragColor = vec4(${X.rich?`skyRich`:`skyColor`}(normalize(d)), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`});this.mesh=new sc(new ep(400,48,32),e),this.mesh.frustumCulled=!1,this.mesh.renderOrder=10}update(e,t,n){i5.time.value=n,i5.fog=this.fog,this.mesh.quaternion.setFromRotationMatrix(new K().extractRotation(e));let r=n5.clone().transformDirection(e).transformDirection(t);i5.sunV[0]=r.x,i5.sunV[1]=r.y,i5.sunV[2]=r.z,r.set(0,1,0).transformDirection(e).transformDirection(t),i5.upV[0]=r.x,i5.upV[1]=r.y,i5.upV[2]=r.z}environment(e,t,n=0){let r=this.oven;if(!r){let t={sun:i5.sun,fogC:i5.fogC,time:{value:3},wood:{value:0},wx:{value:new Float32Array(4)},snow:{value:0}},n=new na,i=new Sg(512,{type:w});n.add(new sc(new ep(20,96,64),new fp({side:1,uniforms:t,vertexShader:`varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,fragmentShader:`varying vec3 d; uniform vec3 sun, fogC; uniform vec4 wx; uniform float time, wood, snow;${l5}${d5}
// 가문비 한 줄: 한 바퀴에 N 그루. 삐죽한 끝과 층진 가지가 도장에 비친다
float firs(float az, float el, float N, float base, float tall, float some, float sd){ float a = (az/6.2831853 + .5)*N, m = 0.; for (int k = -1; k <= 1; k++) { float i = mod(floor(a) + float(k), N), h = h2(vec2(i, sd)), j = h2(vec2(sd + 5., i)); if (j > some) continue; float x = abs(fract(a) - float(k) - .5 - (j/some - .5)*.7), H = tall*(.45 + .55*h), t = (el - base)/H; if (t < 1.) m = max(m, smoothstep(.02, -.02, x - (1. - t)*.44*(.62 + .38*fract(t*7. + h*3.)))); } return m; }
void main(){ vec3 n = normalize(d); float az = atan(n.x, n.z), el = asin(n.y); vec3 c = skyColor(vec3(n.x, max(n.y, 0.), n.z))*2.1; float hill = .035 + .10*smoothstep(.35,-.3, n.x)*fb(vec2(az*2.3, 4.)) + wood*(.16 + .16*fb(vec2(az*5., 3.)) + .05*n2(vec2(az*31., 1.)));
  vec3 h = mix(mix(vec3(.16,.19,.17), vec3(.055,.075,.050), wood), vec3(.10,.12,.09), fb(vec2(az*20., el*30.))); h = mix(h, vec3(.42,.44,.46), snow*.55); { float side = smoothstep(.75, .15, n.x), f = max(firs(az, el, 74., hill - .05, .20, .30 + .45*side, 1.)*.86, firs(az, el, 41., hill - .08, .36, .16 + .34*side, 7.)); c = mix(c, mix(h, vec3(.030,.042,.030) + snow*.16, .72), f); } c = mix(c, h, smoothstep(hill + .012, hill - .012, el)); vec3 g = mix(vec3(.13,.135,.125), vec3(.30,.32,.33), pow(fb(n.xz/max(-n.y,.05)*2.), 2.)); g = mix(g, vec3(.78,.80,.83), snow*.7)*mix(1., 1.35, wx.w); c = mix(c, g, smoothstep(.0, -.03, el)); gl_FragColor = vec4(c, 1.); }`}))),r=this.oven={u:t,s:n,to:i,cam:new eg(.1,100,i),pm:new C_(e)}}return r.u.wx.value.set(i5.wx),r.u.wx.value[3]=0,r.u.wood.value=t,r.u.snow.value=n,r.cam.update(e,r.s),this.env=r.pm.fromCubemap(r.to.texture,this.env),this.env.texture}env;oven};function p5(e,t){e.matrixAutoUpdate=e.matrixWorldAutoUpdate=!1,e.matrixWorld=t.matrixWorld,e.receiveShadow=!0,t.add(e)}var m5=X.sun*2,h5=400,g5=Math.max(X.shaft??0,1),_5=Math.max(X.bounce??0,1);function v5(){let e=J;if(!e.opaque_fragment.includes(`hot`)){if(!e.opaque_fragment.includes(`gl_FragColor = vec4( outgoingLight, diffuseColor.a );`))throw Error(`three 의 화소 내놓는 식이 바뀌었다`);e.opaque_fragment+=`
{ float hot = abs(gl_FragColor.r) + abs(gl_FragColor.g) + abs(gl_FragColor.b); gl_FragColor.rgb = hot < 1e9 ? clamp(gl_FragColor.rgb, 0., 64.) : clamp(diffuseColor.rgb, 0., 1.)*.3; }
`,fp.prototype.onBeforeCompile=function(e){let t=e.fragmentShader,n=t.search(/void\s+main\s*\(/);if(n<0||!t.includes(`gl_FragColor`))return;let r=t.indexOf(`{`,n),i=0;for(;r<t.length;r++)if(t[r]===`{`)i++;else if(t[r]===`}`&&!--i)break;r>=t.length||(e.fragmentShader=t.slice(0,r)+`
 gl_FragColor = dot(abs(gl_FragColor), vec4(1.)) < 1e9 ? gl_FragColor : ${!this.transparent&&/uniform[^;]*\bfogC\b/.test(t)?`vec4(fogC, 1.)`:`vec4(0.)`};
`+t.slice(r))}}}function y5(){if(!X.soft)return;let e=J,t=e.shadowmap_pars_fragment,n=t.lastIndexOf(`float getShadow( sampler2D shadowMap`),r=t.lastIndexOf(`#endif`,t.indexOf(`#if NUM_SUN_LIGHT_SHADOWS`,n));if(n<0||r<n)throw Error(`three 의 그림자 식이 바뀌었다`);e.shadowmap_pars_fragment=t.slice(0,n)+`
vec2 vogel(float i, float n){ float a = i*2.399963 + .7; return vec2(cos(a), sin(a))*sqrt((i + .5)/n); }
/** 네 칸을 섞어 읽는다. 1 이면 볕 */
float litAt(sampler2D m, vec2 uv, vec2 size, float z){ vec2 p = uv*size - .5, f = fract(p); ivec2 i = ivec2(floor(p)); vec4 d = vec4(texelFetch(m, i, 0).r, texelFetch(m, i + ivec2(1,0), 0).r, texelFetch(m, i + ivec2(0,1), 0).r, texelFetch(m, i + ivec2(1,1), 0).r); d = step(vec4(z), d); return mix(mix(d.x, d.y, f.x), mix(d.z, d.w, f.x), f.y); }
float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
  vec3 c = shadowCoord.xyz/shadowCoord.w; c.z += shadowBias; if (c.x < .001 || c.x > .999 || c.y < .001 || c.y > .999 || c.z > 1.) return 1.;
  float rim = smoothstep(.5, .44, max(abs(c.x - .5), abs(c.y - .5))), s = 0.;
#ifdef LAMBERT
  for (int i = 0; i < 4; i++) { vec2 o = vogel(float(i), 4.)*${(.09/m5).toFixed(7)}; s += step(c.z - ${(.05/h5).toFixed(7)}, textureLod(shadowMap, c.xy + o, 0.).r); } return mix(1., s*.25, shadowIntensity*rim);
#else
  float n = 0., deep = 0.; for (int i = 0; i < 10; i++) { vec2 o = vogel(float(i), 10.); float d = textureLod(shadowMap, c.xy + o*${(.42/m5).toFixed(7)}, 0.).r, k = c.z - length(o)*${(.504/h5).toFixed(7)}; if (d < k) { deep += c.z - d; n += 1.; } }
  if (n < .5) return 1.;
  float r = clamp(deep/n*${(h5*.0088).toFixed(4)}, ${(m5/X.shadow*.75).toFixed(5)}, .46);      // 가린 것까지의 거리 x 해의 반지름. 옅은 구름 낀 하늘이라 조금 넓다
  for (int i = 0; i < ${X.soft}; i++) { vec2 o = vogel(float(i), ${X.soft}.)*r; s += litAt(shadowMap, c.xy + o/${m5.toFixed(1)}, shadowMapSize, c.z - length(o)*${(1.2/h5).toFixed(7)}); }
  return mix(1., s/${X.soft}., shadowIntensity*rim);
#endif
}
`+t.slice(r)}var b5={map:{value:null},on:{value:0}},x5={light:null,dir:{value:new U(0,1,0)},power:{value:new U},map:{value:null},mat:{value:new K},thick:{value:0},lamps:{value:new G}},S5=`varying vec2 u; uniform sampler2D dep; uniform mat4 ip; float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056, .00583715)))); }
vec3 at(vec2 q){ float d = textureLod(dep, q, 0.).r; vec4 v = ip*vec4(vec3(q, d)*2. - 1., 1.); vec3 p = v.xyz/v.w; return d > .99999 ? normalize(p)*400. : p; }`,C5=`${S5}
uniform mat4 iv, sm; uniform sampler2D sh; uniform vec3 dir, power; uniform vec4 lamps; uniform float thick, seed;
float air(vec3 p){ return 1. + .5*sin(p.x*.21 + p.z*.13)*sin(p.y*.6 + p.z*.09); }
void main(){ vec3 v = at(u), C = iv[3].xyz, D = mat3(iv)*v; float z = length(v), L = min(z, 80.); D /= z; vec3 sum = vec3(0.); float j = ign(gl_FragCoord.xy + seed*61.), s = dot(D, dir), g = .70, ph = .04 + .55*(1. - g*g)/pow(1. + g*g - 2.*g*s, 1.5);
  if (power.x > .002 || lamps.x > .01) for (int i = 0; i < ${g5}; i++) { float a = (float(i) + j)/${g5}., t = L*a*a, dt = L*2.*a/${g5}.; vec3 p = C + D*t; float k = air(p)*exp(-t*thick*1.6)*dt*thick;
    if (power.x > .002) { vec3 q = (sm*vec4(p, 1.)).xyz; float lit = q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1. ? step(q.z - .0002, textureLod(sh, q.xy, 0.).r) : 1.; sum += power*(lit*ph*k); }
    if (lamps.x > .01) for (int e = 0; e < 2; e++) { vec3 o = p - vec3(e == 0 ? .66 : -.66, .62, 2.0); float r = length(o); if (o.z > 0.) { vec3 w = o/max(r, .01); float c = exp(-(w.x*w.x*16. + pow(abs(w.y + .035), 2.)*150.)); sum += vec3(1., .94, .84)*(c*lamps.x*k*3.2/(1. + r*r*.02)); } } }
  gl_FragColor = vec4(min(sum, vec3(4.)), z); }`,w5=`${S5}
uniform sampler2D pic; uniform vec2 px; uniform float zoom, seed;
void main(){ vec3 p = at(u); float z = -p.z; if (z > 120.) { gl_FragColor = vec4(0., 0., 0., z); return; }
  vec3 r = at(u + vec2(px.x, 0.)) - p, l = p - at(u - vec2(px.x, 0.)), t = at(u + vec2(0., px.y)) - p, b = p - at(u - vec2(0., px.y)), n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b));
  float R = clamp(z*.42, .35, 6.), s = min(R*zoom/z, .34), j = ign(gl_FragCoord.xy + seed*37.); vec3 sum = vec3(0.);
  for (int i = 0; i < ${_5}; i++) { float k = (float(i) + .5)/${_5}., a = (float(i) + j)*2.399963; vec2 q = u + vec2(cos(a)*px.x/px.y, sin(a))*s*k; if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) continue; vec3 v = at(q) - p; float m = length(v), w = max(dot(n, v)/max(m, 1e-3) - .06, 0.)*smoothstep(R*1.5, R*.3, m); sum += min(textureLod(pic, q, 0.).rgb, vec3(3.))*(w*k*2.); }
  gl_FragColor = vec4(sum/${_5}., z); }`,T5=`varying vec2 u; uniform sampler2D src; uniform vec2 dir; void main(){ vec4 c = textureLod(src, u, 0.); vec3 s = c.rgb; float w = 1.; for (int i = -5; i < 6; i++) { if (i == 0) continue; vec4 t = textureLod(src, u + dir*float(i), 0.); float k = exp(-float(i*i)/14.)*max(0., 1. - abs(t.a - c.a)/(c.a*.06 + .05)); s += t.rgb*k; w += k; } gl_FragColor = vec4(s/w, c.a); }`,E5=`varying vec2 u; void main(){ u = position.xy*.5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`,e7=`vec3 ok(vec3 c){ return abs(c.r) + abs(c.g) + abs(c.b) < 1e9 ? clamp(c, 0., 64.) : c.r + c.g + c.b > 1e9 ? vec3(64.) : vec3(0.); }
`,t7={scene4:{value:null},depthT:{value:null},res:{value:new H(1,1)},projM:{value:new K}},n7=`uniform sampler2D depthT; uniform vec2 res; void behind(){ if (texture2D(depthT, gl_FragCoord.xy/res).r < gl_FragCoord.z - 2e-6) discard; }`,r7=`uniform int huntN; uniform vec4 hunt[2], aim[2]; uniform float mist, cab;
vec3 hunted(vec3 c, vec3 p, float inside){ if (huntN < 1) return c; vec3 e = iv[3].xyz, d = p - e; float T = max(length(d), 1e-3), on = 0., air = 0.; d /= T;
  for (int i = 0; i < 2; i++) { if (i >= huntN) break; vec3 A = hunt[i].xyz, b = aim[i].xyz, v = p - A, w = e - A; float L = aim[i].w, W = hunt[i].w, u = dot(v, b), r = length(v - b*u)/(.25 + max(u, 0.)*.125);
    on += W*step(0., u)*smoothstep(L + 30., L + 10., u)*(.70*smoothstep(1.08, .80, r) + .50*exp(-5.*r*r));
    float k = dot(d, b), q = max(1. - k*k, 4e-3), m = clamp(dot(e + d*clamp((k*dot(b, w) - dot(d, w))/q, 0., T) - A, b), 0., L), s = clamp(dot(A + b*m - e, d), 0., T), R = .25 + m*.125, h = length(e + d*s - A - b*m)/R; air += W*exp(-2.8*h*h)/(R*sqrt(q) + .5); }
  on *= mix(1., .10, inside*cab); return c*(1. + on/(.22 + 1.6*dot(c, vec3(.3,.59,.11)))) + vec3(.92,.96,1.)*(air*mist + on*.012); }`,i7=X.blur>10?E8?18:24:X.blur>6?16:8,a7=class{r;a;b;q;g;flip=0;quad=new sc(new es().setAttribute(`position`,new po([-1,-1,0,3,-1,0,-1,3,0],3)));cam=new vh(-1,1,1,-1,0,1);blur;down;gauss;out;lensM;c;t=0;shade=null;real=null;focus=8;lens=0;film=0;over=1;low=.12;boxes=Array.from({length:i7},()=>({inv:new K,back:new K,size:new U(1.1,1.7,2.45)}));boxN=0;hunt=[new G,new G];aim=[new G,new G];huntN=0;mist=.05;cab=0;mine=new G(1,1.35,-2.3,2.35);foe=new U(1.1,1.7,2.45);fit(e){e?(this.mine.set(e.size[1]/2+.03,e.size[2]+.04,e.tail-.07,e.nose+.13),this.foe.set(e.size[1]/2+.13,e.size[2]+.39,Math.max(e.nose,-e.tail)+.22)):(this.mine.set(1,1.35,-2.3,2.35),this.foe.set(1.1,1.7,2.45))}constructor(e){this.r=e;let t={type:w,magFilter:m,minFilter:m};this.a=new hr(4,4,{...t,...X.thin&&e.extensions.has(`EXT_color_buffer_float`)?{type:k,format:j}:{},samples:X.msaa,depthTexture:new lu(4,4,S)}),this.b=new hr(4,4,{...t,depthBuffer:!1}),this.q=[0,1].map(()=>new hr(1,1,{...t,depthBuffer:!1})),this.g=[0,1].map(()=>new hr(1,1,{...t,depthBuffer:!1})),this.quad.frustumCulled=!1,this.c=new hr(1,1,{...t,depthBuffer:!1});let n=(e,t,n=!1)=>new fp({uniforms:e,vertexShader:E5,fragmentShader:t,depthTest:!1,depthWrite:!1,toneMapped:n,blending:0});this.blur=n({src:{value:null},dep:{value:null},dim:{value:null},ray:{value:null},kick:{value:null},ip:{value:new K},iv:{value:new K},pv:{value:new K},back:{value:new K},seed:{value:0},amt:{value:1},boxN:{value:0},foe:{value:this.boxes.map(e=>e.size)},mine:{value:this.mine},low:{value:.12},boxI:{value:this.boxes.map(e=>e.inv)},boxB:{value:this.boxes.map(e=>e.back)},huntN:{value:0},hunt:{value:this.hunt},aim:{value:this.aim},mist:{value:0},cab:{value:0}},`varying vec2 u; uniform sampler2D src, dep, dim, ray, kick; uniform mat4 ip, iv, pv, back; uniform float seed, amt; uniform int boxN; uniform vec3 foe[${i7}]; uniform mat4 boxI[${i7}], boxB[${i7}];
${e7}vec3 pic(vec2 q){ return ok(texture2D(src, q).rgb${X.ao?`*textureLod(dim, q, 0.).r`:``}); }
vec3 place(vec2 q, float d){ vec4 v = ip*vec4(vec3(q, d)*2. - 1., 1.); vec3 p = v.xyz/v.w; if (d > .99999) p = normalize(p)*300.; return (iv*vec4(p, 1.)).xyz; }
uniform vec4 mine; uniform float low;
bool car(vec3 p){ return (abs(p.x) < mine.x && p.y > low && p.y < mine.y && p.z > mine.z && p.z < mine.w) || (abs(p.x) < 1.2 && p.y > .70 && p.y < 1.02 && p.z > .2 && p.z < 1.1 && mine.x < 1.001); }
${X.shaft?`vec3 lit(vec3 c){ return c*(1. + textureLod(kick, u, 0.).rgb*9./(1. + 7.*dot(c, vec3(.3,.59,.11)))) + textureLod(ray, u, 0.).rgb; }`:`#define lit(c) (c)`}
${r7}
void main(){ vec3 p = place(u, texture2D(dep, u).r), c = pic(u); if (car(p)) { gl_FragColor = vec4(hunted(lit(c), p, 1.), 0.); return; }
  vec3 o = (back*vec4(p, 1.)).xyz; for (int i = 0; i < ${i7}; i++) { if (i >= boxN) break; vec3 k = (boxI[i]*vec4(p, 1.)).xyz; if (abs(k.x) < foe[i].x && k.y > .06 && k.y < foe[i].y && abs(k.z) < foe[i].z) o = (boxB[i]*vec4(p, 1.)).xyz; }      // 달리는 다른 차는 그 차의 움직임만큼만 번진다
  vec4 e = pv*vec4(o, 1.); vec2 v = e.w > .05 ? (u - (e.xy/e.w*.5 + .5))*amt : vec2(0.); float l = length(v); v *= min(1., .055/max(l, 1e-6)); vec3 s = c; float n = 1., j = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))) + seed);
  ${X.blur?``:`j = 0.; `}if (l > .0004) for (int i = 0; i < ${X.blur}; i++) { vec2 q = u + v*((float(i) + j)/${Math.max(X.blur,1)}. - .5); if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) continue; if (!car(place(q, texture2D(dep, q).r))) { s += pic(q); n += 1.; } }
  gl_FragColor = vec4(hunted(lit(s/n), p, 0.), 1.); }`),X.shaft&&(this.real={t:[0,1,2].map(()=>new hr(1,1,{...t,depthBuffer:!1})),shaft:n({dep:{value:null},ip:{value:new K},iv:{value:new K},sm:x5.mat,sh:x5.map,dir:x5.dir,power:x5.power,lamps:x5.lamps,thick:x5.thick,seed:{value:0}},C5),bounce:n({dep:{value:null},pic:{value:null},ip:{value:new K},px:{value:new H},zoom:{value:1},seed:{value:0}},w5),even:n({src:{value:null},dir:{value:new H}},T5)}),this.down=n({src:{value:null},px:{value:new H}},`varying vec2 u; uniform sampler2D src; uniform vec2 px; void main(){ vec4 s = vec4(0.); for (int i = -1; i < 2; i += 2) for (int j = -1; j < 2; j += 2) { vec4 t = texture2D(src, u + vec2(i, j)*px); s += vec4(min(t.rgb, vec3(6.))*t.a, t.a); } gl_FragColor = s*.25; }`),this.gauss=n({src:{value:null},dir:{value:new H}},`varying vec2 u; uniform sampler2D src; uniform vec2 dir; ${e7}void main(){ vec3 s = vec3(0.); float w = 0.; for (int i = -8; i < 9; i++) { float k = exp(-float(i*i)/26.); s += ok(texture2D(src, u + dir*float(i)).rgb)*k; w += k; } gl_FragColor = vec4(s/w, 1.); }`),X.ao&&(this.shade={t:[0,1].map(()=>new hr(1,1,{...t,depthBuffer:!1})),find:n({dep:{value:null},ip:{value:new K},px:{value:new H},zoom:{value:1},seed:{value:0}},`varying vec2 u; uniform sampler2D dep; uniform mat4 ip; uniform vec2 px; uniform float zoom, seed;
vec3 at(vec2 q){ vec4 v = ip*vec4(vec3(q, textureLod(dep, q, 0.).r)*2. - 1., 1.); return v.xyz/v.w; }
void main(){ vec3 p = at(u); float z = -p.z; if (z > 90.) { gl_FragColor = vec4(1., z, 0., 1.); return; }
  vec3 r = at(u + vec2(px.x, 0.)) - p, l = p - at(u - vec2(px.x, 0.)), t = at(u + vec2(0., px.y)) - p, b = p - at(u - vec2(0., px.y)), n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b));
  float R = clamp(z*.16, .07, 1.3), s = min(R*zoom/z, .16), a = 0., j = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), j2 = fract(j*7.31 + .37);      // R: 살피는 거리(m). 가까운 운전석은 틈새만, 바깥은 한 걸음쯤
  for (int i = 0; i < ${X.ao*2}; i++) { float g = (float(i) + j)*${(Math.PI/X.ao).toFixed(5)}; vec2 d = vec2(cos(g)*px.x/px.y, sin(g))*s; float top = 0.;
    for (int k = 0; k < ${X.ao+2}; k++) { float f = (float(k) + .35 + j2*.6)/${X.ao+2}.; vec3 v = at(u + d*f*f) - p; float m = length(v); top = max(top, (dot(n, v)/max(m, 1e-4) - .10 - z*.0012)*smoothstep(R*1.6, R*.5, m)); } a += clamp(top, 0., 1.); }
  gl_FragColor = vec4(mix(1. - .92*a/${X.ao*2}., 1., smoothstep(45., 90., z)), z, 0., 1.); }`),even:n({src:{value:null},dir:{value:new H}},`varying vec2 u; uniform sampler2D src; uniform vec2 dir; void main(){ vec2 c = textureLod(src, u, 0.).rg; float s = c.r, w = 1.; for (int i = -4; i < 5; i++) { if (i == 0) continue; vec2 t = textureLod(src, u + dir*float(i), 0.).rg; float k = exp(-float(i*i)/9.)*max(0., 1. - abs(t.g - c.g)/(c.g*.03 + .01)); s += t.r*k; w += k; } gl_FragColor = vec4(s/w, c.g, 0., 1.); }`)}),this.lensM=n({src:{value:null},dep:{value:null},ip:{value:new K},focus:{value:8},amt:{value:0},asp:{value:1.78},seed:{value:0}},`varying vec2 u; uniform sampler2D src, dep; uniform mat4 ip; uniform float focus, amt, asp, seed;
${e7}float far(vec2 q){ float d = texture2D(dep, q).r; vec4 v = ip*vec4(q*2. - 1., d*2. - 1., 1.); return d > .99999 ? 4000. : -v.z/v.w; }
float coc(float z){ return clamp(amt*(z - focus)/z, -1., 1.)*.0125; }
void main(){ float z = far(u), r0 = coc(z), R = max(abs(r0), .0); vec3 c = ok(texture2D(src, u).rgb); float n = 1., j = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))) + seed)*6.2832; float reach = max(R, .0035*amt);
  for (int i = 0; i < 28; i++) { float k = sqrt((float(i) + .5)/28.), a = float(i)*2.39996 + j*.16, w = cos(3.14159/6.)/cos(mod(a, 1.0472) - .5236); vec2 o = vec2(cos(a)/asp, sin(a))*k*mix(1., w, .6)*reach; float zs = far(u + o), cs = abs(coc(zs)), g = zs < z - .15 ? smoothstep(-.0008, .0008, cs - k*reach) : smoothstep(-.0008, .0008, max(min(cs, R), .0) - k*reach); vec3 t = ok(texture2D(src, u + o).rgb); g *= 1. + .35*min(max(t.r, max(t.g, t.b)), 4.); c += t*g; n += g; }
  gl_FragColor = vec4(c/n, 1.); }`),this.out=n({src:{value:null},glow:{value:null},seed:{value:0},film:{value:0},px:{value:new H},wx:{value:i5.wx}},`varying vec2 u; uniform sampler2D src, glow; uniform float seed, film; uniform vec4 wx; float h(vec2 p){ p = fract(p*vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y)*p.x); }
${e7}uniform vec2 px; vec3 shrink(vec2 p){ vec3 c = ok(texture2D(src, p).rgb); if (px.x > 0.) { vec2 a = px*vec2(.125, .375), b = px*vec2(.375, -.125); c = (ok(texture2D(src, p + a).rgb) + ok(texture2D(src, p - a).rgb) + ok(texture2D(src, p + b).rgb) + ok(texture2D(src, p - b).rgb))*.25; } return c; }      // 크게 그린 화면을 줄일 때는 네 군데를 고루 읽는다
void main(){ vec2 q = u - .5; ${X.rich?`float r2 = dot(q, q); vec3 c = shrink(u); { vec2 o = q*r2*.0034; c.r = ok(texture2D(src, u + o).rgb).r*.5 + c.r*.5; c.b = ok(texture2D(src, u - o).rgb).b*.5 + c.b*.5; } { vec2 e = vec2(dFdx(u.x), dFdy(u.y))*.9; vec3 n4 = (ok(texture2D(src, u + vec2(e.x, 0.)).rgb) + ok(texture2D(src, u - vec2(e.x, 0.)).rgb) + ok(texture2D(src, u + vec2(0., e.y)).rgb) + ok(texture2D(src, u - vec2(0., e.y)).rgb))*.25; c = max(c + clamp((c - n4)*.42, -.10*c - .004, .10*c + .004), 0.); }
  vec3 gl = texture2D(glow, u).rgb; c = mix(c, gl, .050 + .045*film) + min(max(gl - 1.6, 0.), 2.)*vec3(.050,.038,.030);`:`vec3 c = ${X.bloom?`mix(shrink(u), texture2D(glow, u).rgb, .075 + .045*film)`:`shrink(u)`};`} c *= 1. - ${X.rich?`.34`:`.42`}*pow(length(q*vec2(1., .72))*1.25, 3.); gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
${X.rich?`  { vec3 t = gl_FragColor.rgb; float day = wx.w, y = dot(t, vec3(.3,.59,.11)); t = mix(t, t*t*(3. - 2.*t), mix(.34, .46, day)); t = mix(vec3(dot(t, vec3(.3,.59,.11))), t, mix(1.10, 1.30, day)); t *= mix(vec3(1.), mix(vec3(.94,.99,1.06), vec3(1.035,1.,.95), smoothstep(.10, .70, y)), day*.7); t.r += .030*max(t.g - max(t.r, t.b), 0.)*4.; gl_FragColor.rgb = t; }`:``}
  float g = h(gl_FragCoord.xy + seed*917.) + h(gl_FragCoord.yx + seed*331. + 17.) - 1.; float lum = dot(gl_FragColor.rgb, vec3(.3, .59, .11)); gl_FragColor.rgb += g*(.011 + .020*film*(1. - lum*.7)); }`,!0)}async warm(e,t){this.r.setRenderTarget(this.a);let n=this.r.compileAsync(e,t);this.r.setRenderTarget(null),await n}pass(e,t){this.quad.material=e,this.r.setRenderTarget(t),this.r.render(this.quad,this.cam)}render(e,t,n){let r=this.r.getDrawingBufferSize(new H),i=Math.round(r.x*this.over),a=Math.round(r.y*this.over),o=Math.ceil(i/X.copy),s=Math.ceil(a/X.copy),c=Math.ceil(i/8),l=Math.ceil(a/8);(this.a.width!==i||this.a.height!==a)&&(this.a.setSize(i,a),this.b.setSize(i,a),this.q.forEach(e=>e.setSize(o,s)),this.g.forEach(e=>e.setSize(c,l)),this.r.setClearColor(0,0),this.q.forEach(e=>{this.r.setRenderTarget(e),this.r.clear()})),t.updateMatrixWorld(),t7.res.value.set(i,a),t7.projM.value.copy(t.projectionMatrix),t7.depthT.value=this.a.depthTexture,t7.scene4.value=this.q[this.flip].texture,this.t=(this.t+.618034)%1;let u=this.r.autoClear;if(t.layers.set(0),this.r.setRenderTarget(this.a),this.r.render(e,t),this.shade){let e=this.shade,n=e.find.uniforms,r=e.even.uniforms,o=Math.ceil(i/2),s=Math.ceil(a/2);(e.t[0].width!==o||e.t[0].height!==s)&&e.t.forEach(e=>e.setSize(o,s)),n.dep.value=this.a.depthTexture,n.ip.value.copy(t.projectionMatrixInverse),n.px.value.set(1/i,1/a),n.zoom.value=t.projectionMatrix.elements[5]/2,this.pass(e.find,e.t[0]),r.src.value=e.t[0].texture,r.dir.value.set(1/o,0),this.pass(e.even,e.t[1]),r.src.value=e.t[1].texture,r.dir.value.set(0,1/s),this.pass(e.even,e.t[0]),this.blur.uniforms.dim.value=e.t[0].texture}if(this.real){let e=this.real,n=e.shaft.uniforms,r=e.bounce.uniforms,o=e.even.uniforms,s=Math.ceil(i/2),c=Math.ceil(a/2);(e.t[0].width!==s||e.t[0].height!==c)&&e.t.forEach(e=>e.setSize(s,c));let l=t=>{o.src.value=t.texture,o.dir.value.set(1/s,0),this.pass(e.even,e.t[2]),o.src.value=e.t[2].texture,o.dir.value.set(0,1/c),this.pass(e.even,t)},u=x5.light?.shadow;x5.map.value=u?.map?.depthTexture??null,u&&x5.mat.value.copy(u.matrix),x5.map.value||x5.power.value.set(0,0,0),n.dep.value=r.dep.value=this.a.depthTexture,n.ip.value.copy(t.projectionMatrixInverse),n.iv.value.copy(t.matrixWorld),n.seed.value=0,this.pass(e.shaft,e.t[0]),l(e.t[0]),r.ip.value.copy(t.projectionMatrixInverse),r.pic.value=this.q[this.flip].texture,r.px.value.set(1/i,1/a),r.zoom.value=t.projectionMatrix.elements[5]/2,this.pass(e.bounce,e.t[1]),l(e.t[1]),this.blur.uniforms.ray.value=e.t[0].texture,this.blur.uniforms.kick.value=e.t[1].texture}let d=this.blur.uniforms;d.src.value=this.a.texture,d.dep.value=this.a.depthTexture,d.ip.value.copy(t.projectionMatrixInverse),d.iv.value.copy(t.matrixWorld),d.pv.value.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),d.back.value.copy(n),d.low.value=this.low,d.boxN.value=this.boxN,d.huntN.value=this.huntN,d.mist.value=this.mist,d.cab.value=this.cab,d.seed.value=this.t,this.pass(this.blur,this.b),this.flip^=1;let f=this.q[this.flip];this.down.uniforms.src.value=this.b.texture,this.down.uniforms.px.value.set(1/i,1/a),this.pass(this.down,f),t7.scene4.value=f.texture,t.layers.set(1),this.r.autoClear=!1,this.r.setRenderTarget(this.b);let p=e.background;e.background=null,this.r.render(e,t),e.background=p,t.layers.set(0),this.r.autoClear=u;let m=this.b;if(this.lens>.01){let e=this.lensM.uniforms;(this.c.width!==i||this.c.height!==a)&&this.c.setSize(i,a),e.src.value=this.b.texture,e.dep.value=this.a.depthTexture,e.ip.value.copy(t.projectionMatrixInverse),e.focus.value=this.focus,e.amt.value=this.lens,e.asp.value=i/a,e.seed.value=this.t,this.pass(this.lensM,this.c),m=this.c}let h=this.gauss.uniforms;h.src.value=m.texture;for(let e=0;e<X.bloom;e++)h.dir.value.set((e?2.6:1)/c,0),this.pass(this.gauss,this.g[0]),h.src.value=this.g[0].texture,h.dir.value.set(0,(e?2.6:1)/l),this.pass(this.gauss,this.g[1]),h.src.value=this.g[1].texture;this.out.uniforms.src.value=m.texture,this.out.uniforms.px.value.set(this.over>1?1/r.x:0,1/r.y),this.out.uniforms.film.value=this.film,this.out.uniforms.glow.value=this.g[1].texture,this.out.uniforms.seed.value=this.t,this.pass(this.out,null)}},o7={o:[0,.845,1.005],up:[0,.3,-.954],split:.53,vee:!1,wiper:{arms:[[0,-.04]],len:.6,mid:0,swing:.768,lean:.15,lo:.31,hi:.42,period:1.35,link:{px:-.042,py:-.03,ex:-.04,ey:.012}}},s7={o:[0,0,0],up:[0,1,0],split:9,vee:!1,wiper:null,lens:!0},c7=.13,l7=()=>{let e=new sc(new wf(.27,.16),new gs({visible:!1}));e.name=`glass`;let t=new bi;return t.name=`lens`,t.add(e),t},u7=15.4,d7=1.4,f7=2.6,p7=new U(1,0,0),m7=[[0,0],[0,1],[0,2],[0,3],[0,4],[2,0],[2,1],[2,2],[4,0],[4,1],[6,0]],h7=new U,g7=(e,t)=>m7.map(([n,r])=>e**n*t**r);function _7(e,t){let n=t.length,r=e.map((e,n)=>[...e,t[n]]);for(let e=0;e<n;e++){let t=e;for(let i=e+1;i<n;i++)Math.abs(r[i][e])>Math.abs(r[t][e])&&(t=i);[r[e],r[t]]=[r[t],r[e]];for(let t=0;t<n;t++)if(t!==e){let i=r[t][e]/r[e][e];for(let a=e;a<=n;a++)r[t][a]-=i*r[e][a]}}return r.map((e,t)=>e[n]/e[t])}var v7=class{pane;period;drops;film;sim;pA;pB;parts=[];k;side;uni;turn(e){let t=this.arm;return t.swing*2*Math.PI/t.period*Math.sin(e/t.period*2*Math.PI)}O;B;N;arm;arms;link;far={a:.52,b0:-.05,b1:1.15};constructor(e,t,n=o7){this.pane=n;let r=n===o7,i=this.O=new U().fromArray(n.o),a=this.B=new U().fromArray(n.up).normalize(),o=this.N=new U().crossVectors(a,p7).normalize(),s=n.wiper;this.arms=(s?.arms??[[0,0]]).map(([e,t])=>({px:e,py:t,len:s?.len??.01,swing:s?.swing??0,lean:s?.lean??0,lo:s?.lo??0,hi:s?.hi??0,period:s?.period??1.35,mid:s?.mid??0}));let c=this.arm=this.arms[0];this.period=c.period,this.link=s?.link??null;let l=n.split,u=e=>n.vee?Math.sqrt(Math.abs(e)):e,d=[];e.updateMatrixWorld(!0),e.getObjectByName(`glass`).traverse(e=>{e instanceof sc&&!/frit/.test(e.material.name)&&d.push(e)});let f=[],p=[],m=[new U,new U,new U],h=new U,g=new U,_=new U,v=e.matrixWorld.clone().invert(),y=[0,1].map(()=>({S:m7.map((e,t)=>m7.map((e,n)=>t===n?1e-7:0)),y:m7.map(()=>0)}));for(let e of r?[1]:[1,-1])if(!f.length)for(let t of d){let n=t.geometry.attributes.position,s=t.geometry.index,c=v.clone().multiply(t.matrixWorld);for(let t=0;t<s.count;t+=3){for(let e=0;e<3;e++)m[e].fromBufferAttribute(n,s.getX(t+e)).applyMatrix4(c);if(h.subVectors(m[1],m[0]).cross(g.subVectors(m[2],m[0])).normalize(),!(r?h.y<.45||Math.max(m[0].z,m[1].z,m[2].z)<-.13||Math.abs(h.x)>.8:h.dot(o)*e<.55||Math.abs(_.subVectors(m[0],i).dot(o))>.35))for(let e of m){_.subVectors(e,i);let t=_.dot(p7),n=_.dot(a),r=g7(u(t),n),s=_.dot(o),{S:c,y:d}=y[+(Math.abs(t)>l)];r.forEach((e,t)=>{d[t]+=e*s,r.forEach((n,r)=>c[t][r]+=e*n)}),f.push(e.x+h.x*.0012,e.y+h.y*.0012,e.z+h.z*.0012),p.push(t,n)}}}[this.k,this.side]=y.map(e=>_7(e.S,e.y));let b=new es;b.setAttribute(`position`,new po(f,3)),b.setAttribute(`uv`,new po(p,2));let x=.775,S=-.15,C=1.45;if(!r){C=x=S=0;for(let e=0;e<p.length;e+=2)x=Math.max(x,Math.abs(p[e])),S=Math.min(S,p[e+1]),C=Math.max(C,p[e+1]);this.far={a:x,b0:S,b1:C},x+=.025,S-=.05,C+=.05-S}for(let[t,n]of[[`arm`,0],[`link`,0],[`blade`,0],[`arm`,1],[`blade`,1]])s&&n<this.arms.length&&(t!==`link`||this.link)&&e.getObjectByName(`wiper_`+t+(n?2:``))?.traverse(e=>{if(!(e instanceof sc))return;let r=e.geometry,s=r.attributes.position,c=v.clone().multiply(e.matrixWorld),l=[],[u,d,f,p]=this.bar(t,0,n),m=Math.sqrt(f*f+p*p);for(let e=0;e<s.count;e++){_.fromBufferAttribute(s,e).applyMatrix4(c).sub(i);let t=_.dot(p7),n=_.dot(a),r=t-u,h=n-d;l.push((r*f+h*p)/m/m,(r*p-h*f)/m,_.dot(o)-this.height(t,n))}e.frustumCulled=!1,this.parts.push({geo:r,n0:Float32Array.from(r.attributes.normal.array),kind:t,arm:n,rest:Float64Array.from(l)})});let w=.0025,T=Math.round(2*x/w),E=Math.round(C/w),D=new Uint8Array(T*E),O=0;for(let e=0;e<p.length;e+=6){let[t,n,r,i,a,o]=p.slice(e,e+6),s=(i-o)*(t-a)+(a-r)*(n-o);if(!(Math.abs(s)<1e-12))for(let e=Math.max(0,Math.floor((Math.min(n,i,o)-S)/w));e<=Math.min(E-1,Math.ceil((Math.max(n,i,o)-S)/w));e++)for(let c=Math.max(0,Math.floor((Math.min(t,r,a)+x)/w));c<=Math.min(T-1,Math.ceil((Math.max(t,r,a)+x)/w));c++){let l=(c+.5)*w-x,u=(e+.5)*w+S,d=((i-o)*(l-a)+(a-r)*(u-o))/s,f=((o-n)*(l-a)+(t-a)*(u-o))/s;d>-.02&&f>-.02&&d+f<1.02&&!D[e*T+c]&&(D[e*T+c]=1,O++)}}let k=(e,t)=>{let n=Math.floor((e+x)/w),r=Math.floor((t-S)/w);return n>=0&&r>=0&&n<T&&r<E&&D[r*T+n]===1};this.sim=new h4(this.arms,(e,t,n)=>k(e-n,t)&&k(e+n,t)&&k(e,t-n)&&k(e,t+n),O*w*w,Math.round(1450*X.rain*(n.lens?.12:1)),r?void 0:{a:x-.025,b:S+.05,h:C-.1}),X.plain&&(this.sim.pace=.02),this.sim.slope=r?.3:a.y,this.uni={k:{value:this.k},k2:{value:this.side},axO:{value:i},axA:{value:p7},axB:{value:a},axN:{value:o},world:{value:t},time:{value:0},arm:{value:new G(c.px,c.py,c.len,c.swing)},bl:{value:new G(c.lean,c.lo,c.hi,c.period)},arm2:{value:new G(this.arms[1]?.px??0,this.arms[1]?.py??0,this.arms.length,c.mid)},...t7};let A=`uniform mat4 projM; uniform sampler2D scene4; uniform samplerCube world; uniform vec3 axB;
float eyeZ(float d){ return projM[3][2]/(d*2. - 1. + projM[2][2]); }
/** 유리 바로 너머에 와이퍼가 붙어 있으면 1: 그 앞의 물은 풍경을 비추지 못한다 */
float blade(){ return smoothstep(.10, .06, eyeZ(texture2D(depthT, gl_FragCoord.xy/res).r) - eyeZ(gl_FragCoord.z)); }
vec3 through(vec2 d, vec3 v, float far){ vec2 su = clamp(gl_FragCoord.xy/res - d*vec2(.10, .19)*far, .01, .99); vec4 sc = texture2D(scene4, su); vec3 dir = normalize(v - (vec3(1.,0.,0.)*d.x + axB*d.y)*1.25*far); return mix(textureCube(world, dir).rgb*.42, sc.rgb/max(sc.a, .01), smoothstep(.05, .5, sc.a)); }`,j=new Sh;j.setAttribute(`position`,new po([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)),j.setIndex([0,1,2,0,2,3]);let M=f4+48*this.arms.length;this.pA=new Tc(new Float32Array(M*4),4).setUsage(Tt),this.pB=new Tc(new Float32Array(M*4),4).setUsage(Tt),j.setAttribute(`pA`,this.pA),j.setAttribute(`pB`,this.pB),j.instanceCount=0,this.drops=new sc(j,new fp({transparent:!0,depthWrite:!1,side:2,uniforms:this.uni,vertexShader:`attribute vec4 pA, pB; uniform float k[11], k2[11]; uniform vec3 axO, axA, axB, axN; uniform vec2 res; varying vec2 q, dr; varying vec3 vd; varying float sd, al, hit;
float poly(float a2, float b, float k[11]){ return k[0] + b*(k[1] + b*(k[2] + b*(k[3] + b*k[4]))) + a2*(k[5] + b*(k[6] + b*k[7]) + a2*(k[8] + b*k[9] + a2*k[10])); }
float hgt(vec2 g){ float s = ${n.vee?`abs(g.x)`:`g.x*g.x`}; return abs(g.x) > ${l.toFixed(4)} ? poly(s, g.y, k2) : poly(s, g.y, k); }
vec3 on(vec2 g){ return axO + axA*g.x + axB*g.y + axN*(hgt(g) - .0016); }
void main(){
  float st = max(length(pB.xy), 1.), t = pB.z; dr = pB.xy/st; hit = exp(-t/.040); float r = pA.z*(1. + .85*hit);
  float dist = length((modelViewMatrix*vec4(on(pA.xy), 1.)).xyz), px = 2.*dist/(projectionMatrix[1][1]*res.y), g = max(1., .80*px/r); al = 1./(g*g); r *= g;                  // 한 화소보다 작으면 넓히고 그만큼 옅게
  q = position.xy*1.3; sd = pA.w; vec2 at = pA.xy + r*1.3*(dr*position.y*st + vec2(dr.y, -dr.x)*position.x/sqrt(sqrt(st))); vec3 p = on(at);
  vd = p - (inverse(modelMatrix)*vec4(cameraPosition, 1.)).xyz; gl_Position = projectionMatrix*modelViewMatrix*vec4(p, 1.); }`,fragmentShader:`varying vec2 q, dr; varying vec3 vd; varying float sd, al, hit; ${n7} ${A}
void main(){
  behind(); float an = atan(q.y, q.x), l = length(q)*(1. + .11*sin(an*2. + sd*40.) + .075*sin(an*3. + sd*71.) + .04*sin(an*5. + sd*23.)), w = fwidth(l)*.75${n.lens?` + .22`:``}, a = smoothstep(1. + w, 1. - w, l)${n.lens?`*.80`:``}; if (a < .01) discard;
  a = mix(a, a*(.35 + .65*smoothstep(.50, .92, l)), min(1., hit*1.4));                                                                              // 막 부딪힌 방울은 납작하게 퍼진 고리다
  vec2 d = q.x*vec2(dr.y, -dr.x) + q.y*dr; vec3 c = through(d, normalize(vd), smoothstep(-.25, 1., l))*1.06; float rim = smoothstep(.55, 1., l);
  c *= 1. - .62*rim*smoothstep(-.6, .6, d.y); c += vec3(.86,.92,.96)*(.30*smoothstep(.42,.06, length(d - vec2(-.16,.40))) + .16*rim*smoothstep(.1, -.8, d.y));
  gl_FragColor = vec4(c, a*al*(.70 + .26*rim)*(1. - .92*blade()));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`})),this.drops.renderOrder=2,this.drops.layers.set(1),this.drops.frustumCulled=!1,e.add(this.drops),this.film=new sc(b,new fp({transparent:!0,depthWrite:!1,side:2,uniforms:this.uni,vertexShader:`varying vec2 g; varying vec3 vd; void main(){ g = uv; vd = position - (inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,fragmentShader:`varying vec2 g; varying vec3 vd; uniform float time; uniform vec4 arm, bl, arm2; ${n7} ${A}
float h1(float x){ return fract(sin(x*127.1)*43758.5453); } float n1(float x){ float i = floor(x), f = x - i; f = f*f*(3. - 2.*f); return mix(h1(i), h1(i + 1.), f); }
float fine(float x, float p){ return mix(.5, n1(x), smoothstep(1.1, .35, p)); }                                       // 결이 한 화소보다 잘면 고른 막으로 풀린다(멀리서 그물무늬가 안 생긴다)
float off(vec2 ax, float f){ vec2 v = g - ax - arm.z*vec2(sin(f), cos(f)); return v.x*cos(f*bl.x) - v.y*sin(f*bl.x); }      // 날에서 왼쪽으로 떨어진 거리
/** 축이 ax 인 와이퍼가 남긴 물막: 두께, 결의 기울기, 결의 밝기 */
vec3 wet(vec2 ax, vec4 dg, out vec2 u){
  u = vec2(0., 1.); float lo = arm2.w - arm.w, hi = arm2.w + arm.w; if (off(ax, lo) < 0. || off(ax, hi) > 0.) return vec3(0.);
  for (int i = 0; i < 13; i++) { float m = (lo + hi)*.5; if (off(ax, m) > 0.) lo = m; else hi = m; }                             // 날이 이 자리를 지나는 팔의 각
  vec2 v = g - ax - arm.z*vec2(sin(lo), cos(lo)); u = vec2(sin(lo*bl.x), cos(lo*bl.x)); float l = dot(v, u); if (l < -bl.y || l > bl.z) return vec3(0.); float px = length(vec2(dot(dg.xy, u), dot(dg.zw, u))), wd = sqrt(.0026*.0026 + px*px*.5);
  float c = fract(time/bl.w), p1 = acos(clamp((arm2.w - lo)/arm.w, -1., 1.))/6.2831853, p2 = 1. - p1, age = (c >= p2 ? c - p2 : c >= p1 ? c - p1 : c + 1. - p2)*bl.w;
  float s = fine(l*900., px*900.)*.5 + fine(l*260. + 5., px*260.)*.5, f = (l + bl.y)/(bl.y + bl.z), nick = 0.; ${u4.map(e=>`nick = max(nick, exp(-pow(abs(f - ${e.toFixed(3)})*(bl.y + bl.z)/wd, 2.)));`).join(` `)} nick *= .0026/wd; float thick = max(exp(-age/(.05 + .26*s*s))*(.35 + .65*s), max(nick*.55*exp(-age/.80), .13*s*exp(-age/.55))), sl = fine(l*420. + .5, px*420.) - fine(l*420. - .5, px*420.); return vec3(thick, sl, s);
}
void main(){
  behind(); vec4 dg = vec4(dFdx(g), dFdy(g)); vec2 u, u2; vec3 w = wet(arm.xy, dg, u); if (arm2.z > 1.5) { vec3 w2 = wet(arm2.xy, dg, u2); if (w2.x > w.x) { w = w2; u = u2; } } float thick = w.x*(1. - blade()), sl = w.y, s = w.z; if (thick < .02) discard;
  vec3 k = through(u*sl*.16 + vec2(0., .06*thick), normalize(vd), 1.);
  gl_FragColor = vec4(k*(1. + .10*s), thick*(vd.z < 0. ? .13 : .42));                                                            // 밖에서는 어두운 실내 앞이라 옅게
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`})),this.film.renderOrder=1,this.film.layers.set(1),this.film.frustumCulled=!1,e.add(this.film)}height(e,t){let n=g7(this.pane.vee?Math.sqrt(Math.abs(e)):e,t),r=Math.abs(e)>this.pane.split?this.side:this.k,i=0;for(let e=0;e<n.length;e++)i+=n[e]*r[e];return i}bar(e,t,n=0){let r=this.arms[n],i=this.link,a=m4(r,t);return e===`blade`?[a.x,a.y,a.s,a.c]:e===`arm`?[r.px,r.py,a.x-r.px,a.y-r.py]:[i.px,i.py,a.x+i.ex*a.c+i.ey*a.s-i.px,a.y-i.ex*a.s+i.ey*a.c-i.py]}soak(e,t,n){let{O:r,B:i,N:a,far:o,sim:s}=this,c=this.pane.shade,l=t.dot(a),u=t.dot(i),d=f7*a.z,f=f7*i.z,p=(e,t)=>n(r.x+e+i.x*t,r.y+i.y*t,r.z+i.z*t),m=p(0,o.b0),h=p(0,o.b1);s.rate=m&&h?0:s.most*e*d7,s.gate=(e,t,n)=>{let r=l+n*d;return r<.2||c&&Math.abs(e)<c.a&&t-c.out*(u+n*f)/r>c.b||m!==h&&p(e,t)?0:Math.min(1,r/u7/d7)}}strike(e,t,n,r){let i=h7.set(e,t,n).sub(this.O).dot(p7),a=h7.dot(this.B);this.sim.rate>0&&this.sim.gate&&this.sim.gate(i,a,0)>0&&this.sim.struck.push(i,a,.0011+.0013*r)}get plane(){return[this.O,this.N]}seen(e){return h7.copy(e).sub(this.O).dot(this.N)<-.05&&h7.lengthSq()<49}skip(e){this.sim.time=e}again(e,t,n,r){let{sim:i}=this;if(!n||t<=0){i.dry(t),this.skip(e);return}let a=Math.min(t,1.4);i.rate*=Math.min(t/a,3),this.skip(e-a),this.update(e,!0,r)}update(e,t=!0,n=24){this.uni.time.value=e,t&&=!!this.pane.wiper,this.film.visible=t,this.sim.to(e,n,t),this.fill(e),this.wipe(t?p4(this.arm,e):0)}rest(e,t){this.film.visible=!1,this.sim.dry(e),this.fill(t),this.wipe(p4(this.arm,t))}wipe(e){let t=this.k,{O:n,B:r,N:i,far:a}=this,o=this.pane.vee,s=n.x,c=n.y,l=n.z;for(let{geo:n,n0:u,kind:d,arm:f,rest:p}of this.parts){let m=n.attributes.position.array,h=n.attributes.normal.array,[g,_,v,y]=this.bar(d,e,f),b=Math.sqrt(v*v+y*y),x=v/b,S=y/b,C=this.bar(d,0,f),w=new K().makeRotationAxis(i,Math.atan2(v,y)-Math.atan2(C[2],C[3])).elements;for(let e=0,n=0;n<p.length;n+=3,e+=3){let d=p[n],f=p[n+1],b=g+v*d+S*f,C=_+y*d-x*f,T=b<-a.a?-a.a:b>a.a?a.a:b,E=C<a.b0?a.b0:C>a.b1?a.b1:C,D=o?Math.abs(T):T*T,O=t,k=p[n+2]+O[0]+E*(O[1]+E*(O[2]+E*(O[3]+E*O[4])))+D*(O[5]+E*(O[6]+E*O[7])+D*(O[8]+E*O[9]+D*O[10]));m[e]=s+p7.x*b+r.x*C+i.x*k,m[e+1]=c+p7.y*b+r.y*C+i.y*k,m[e+2]=l+p7.z*b+r.z*C+i.z*k;let A=u[e],j=u[e+1],M=u[e+2];h[e]=w[0]*A+w[4]*j+w[8]*M,h[e+1]=w[1]*A+w[5]*j+w[9]*M,h[e+2]=w[2]*A+w[6]*j+w[10]*M}n.attributes.position.needsUpdate=n.attributes.normal.needsUpdate=!0}}fill(e){let t=this.sim,n=this.pA.array,r=this.pB.array,i=t.n;for(let e=0;e<i;e++){let i=e*4,a=Math.sqrt(t.va[e]*t.va[e]+t.vb[e]*t.vb[e]),o=(t.seed[e]-.5)*1.6,s=1.04+.3*t.seed[e]*Math.min(1,t.r[e]/.0015)+Math.min(a*7,1.3),c=Math.min(1,a*60),l=Math.sin(o)*(1-c)+(a?t.va[e]/a:0)*c,u=Math.cos(o)*(1-c)+(a?t.vb[e]/a:0)*c,d=Math.sqrt(l*l+u*u)||1;n[i]=t.a[e],n[i+1]=t.b[e],n[i+2]=t.r[e],n[i+3]=t.seed[e],r[i]=l/d*s,r[i+1]=u/d*s,r[i+2]=t.age[e],r[i+3]=0}this.arms.forEach((a,o)=>{let s=m4(a,p4(a,e)),c=Math.sin(e/a.period*Math.PI*2)>=0?1:-1,l=(a.lo+a.hi)/48;for(let e=0;e<48;e++){let u=Math.min(Math.sqrt(t.bead[o*48+e]/l)*.75,.0032);if(!(u>=3e-4))continue;let d=(e+.5)*l-a.lo,f=c*(.002+u*.8),p=Math.max(1,l*.62/u),m=i++*4;n[m]=s.x+d*s.s+f*s.c,n[m+1]=s.y+d*s.c-f*s.s,n[m+2]=u,n[m+3]=.1+e*.37%.8,r[m]=s.s*p,r[m+1]=s.c*p,r[m+2]=9,r[m+3]=1}}),this.drops.geometry.instanceCount=i;for(let e of[this.pA,this.pB])e.clearUpdateRanges(),e.addUpdateRange(0,i*4),e.needsUpdate=!0}},y7=8.6,b7=1.3,x7=new U(26,10,40),S7=new U(-13,-1.2,-3),C7=1/55,w7=new wn,T7=(e=>()=>(e=e*16807%0x7fffffff)/0x7fffffff)(91),E7=()=>{let e=new Sh;return e.setAttribute(`position`,new po([-1,0,0,1,0,0,1,1,0,-1,1,0],3)),e.setIndex([0,1,2,0,2,3]),e},e9=class{n;m;streaks;splashes;uni={off:{value:new U},vel:{value:new U(b7,-8.6,0)},px:{value:9e-4},depthT:t7.depthT,res:t7.res};roof=new H(99,-99);roofs={value:this.roof};at0;life;rate;last=0;seeds;gone=[new U,new U];flakes;snow={off:{value:new U},vel:{value:new U},cold:c5,px:this.uni.px,depthT:t7.depthT,res:t7.res};constructor(e=1500,t=190){this.n=e,this.m=t;let n=E7(),r=new Float32Array(e*2.5*4);for(let e=0;e<r.length;e++)r[e]=T7();this.seeds=r,n.setAttribute(`seed`,new Tc(r,4)),n.instanceCount=e,this.streaks=new sc(n,new fp({transparent:!0,depthWrite:!1,side:2,uniforms:{...this.uni,roof:this.roofs},vertexShader:`attribute vec4 seed; uniform vec3 off, vel; uniform vec2 roof; uniform float px; varying vec2 q; varying float al;
void main(){ vec3 box = vec3(${x7.toArray().map(e=>e.toFixed(1))}), lo = vec3(${S7.toArray().map(e=>e.toFixed(1))}), p = lo + mod(seed.xyz*box + off, box);
  vec3 a = (modelViewMatrix*vec4(p, 1.)).xyz, b = (modelViewMatrix*vec4(p - vel*${C7.toFixed(5)}*(.7 + .6*seed.w), 1.)).xyz, mid = mix(a, b, position.y), d = b - a; vec3 side = normalize(cross(d, mid));
  float dist = length(mid), want = .0010 + .0008*seed.w, w = max(want, px*dist*.75);                          // 가늘어도 한 화소는 채우고, 그만큼 옅게
  al = want/w*smoothstep(1.4, 3.2, dist)*smoothstep(38., 16., dist)*(.55 + .45*seed.w);
  if (abs(p.x) < 1.12 && p.y < 1.45 && p.z < 2.35) al = 0.; if (p.z > roof.x && p.z < roof.y && abs(p.x) < 7.) al = 0.;      // 차 안과 지붕 밑에는 비가 없다
  q = position.xy; gl_Position = al < .01 || mid.z > -.4 ? vec4(2., 2., 2., 1.) : projectionMatrix*vec4(mid + side*w*position.x, 1.); }`,fragmentShader:`varying vec2 q; varying float al; ${n7}
void main(){ behind(); float a = al*(1. - q.x*q.x)*smoothstep(0., .25, q.y)*smoothstep(1., .6, q.y)*.80; gl_FragColor = vec4(.60, .645, .68, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`}));let i=n.clone();i.instanceCount=0,this.flakes=new sc(i,new fp({transparent:!0,depthWrite:!1,side:2,uniforms:{...this.snow,roof:this.roofs},vertexShader:`attribute vec4 seed; uniform vec3 off, vel; uniform vec2 roof; uniform float px, cold; varying vec2 q; varying float al, sky;
void main(){ vec3 box = vec3(${x7.toArray().map(e=>e.toFixed(1))}), lo = vec3(${S7.toArray().map(e=>e.toFixed(1))}), p = lo + mod(seed.xyz*box + off + vec3(sin(off.y*1.3 + seed.w*40.), 0., cos(off.y*1.1 + seed.w*70.))*.35, box);
  vec3 c = (modelViewMatrix*vec4(p, 1.)).xyz, d = mat3(modelViewMatrix)*vel*${C7.toFixed(5)}; float dist = length(c), want = mix(.0035 + .0050*seed.w*seed.w, .0110 + .0190*seed.w*seed.w*seed.w, cold), w = max(want, px*dist*.8), l = length(d.xy); vec2 u = l > 1e-4 ? d.xy/l : vec2(0., 1.); vec2 o = u*(position.y*2. - 1.)*(w + l*.5) + vec2(-u.y, u.x)*position.x*w;      // 빨리 달리면 길쭉해진다
  al = min(1., want/w*1.15)*smoothstep(.9, 2.4, dist)*smoothstep(38., 20., dist)*w/(w + l*.35); if (abs(p.x) < 1.12 && p.y < 1.45 && p.z < 2.35 && p.z > -2.4) al = 0.; if (p.z > roof.x && p.z < roof.y && abs(p.x) < 7.) al = 0.;
  sky = cold*smoothstep(-.01, .06, dot(normalize(c), normalize((modelViewMatrix*vec4(0., 1., 0., 0.)).xyz)));      // 눈송이는 흐린 하늘을 등지면 어둡고 땅을 등지면 희다
  q = vec2(position.x, position.y*2. - 1.); gl_Position = al < .01 || c.z > -.4 ? vec4(2., 2., 2., 1.) : projectionMatrix*vec4(c + vec3(o, 0.), 1.); }`,fragmentShader:`varying vec2 q; varying float al, sky; ${n7}
void main(){ behind(); float a = al*smoothstep(1., .25, length(q))*.95; if (a < .004) discard; gl_FragColor = vec4(mix(vec3(.74, .77, .80), vec3(.235, .25, .27), sky), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`})),this.flakes.frustumCulled=!1,this.flakes.layers.set(1),this.streaks.frustumCulled=!1,this.streaks.renderOrder=0,this.streaks.layers.set(1);let a=E7(),o=new Float32Array(t*4);this.at0=new Tc(o,4),this.at0.setUsage(Tt),a.setAttribute(`at0`,this.at0),a.instanceCount=t,this.life=Float32Array.from({length:t},()=>T7()),this.rate=Float32Array.from({length:t},()=>5.5+4*T7()),this.splashes=new sc(a,new fp({transparent:!0,depthWrite:!1,side:2,vertexShader:`attribute vec4 at0; varying vec2 q; varying float t, sd;
void main(){ t = fract(at0.w); sd = floor(at0.w); vec4 c = modelViewMatrix*vec4(at0.xyz, 1.); float r = .022 + .026*fract(sd*.377), up = .030 + .050*fract(sd*.619); q = vec2(position.x, position.y); c.xy += vec2(position.x*r*(.5 + t), (position.y - .12)*up); gl_Position = projectionMatrix*c; }`,fragmentShader:`varying vec2 q; varying float t, sd; float dot2(vec2 p, vec2 c, float r){ return smoothstep(r, r*.4, length((p - c)*vec2(1., .8))); }
void main(){ float a = 0.; for (int i = 0; i < 6; i++) { float k = float(i), an = (k - 2.5)*.36 + .3*sin(sd + k*2.), v = .75 + .35*sin(sd*1.7 + k*3.1); vec2 c = vec2(sin(an)*v*t*1.15, .10 + cos(an)*v*t*2.3 - 2.0*t*t); a = max(a, dot2(q, c, .13 - .05*t)); }
  a = max(a, smoothstep(.13, .02, abs(length(vec2(q.x, (q.y - .12)*3.4)) - .85*t - .08))*.55); gl_FragColor = vec4(.62, .67, .70, a*(1. - t)*.75);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`})),this.splashes.frustumCulled=!1,this.splashes.renderOrder=0}amount(e,t){let n=this.streaks.geometry,r=this.splashes.geometry,i=this.flakes.geometry;n.instanceCount=Math.round(this.n*Math.min(e,2.5)),r.instanceCount=Math.round(this.m*Math.min(e,1)),i.instanceCount=Math.round(this.n*(2.4-.6*c5.value)*Math.min(t,1))}get fall(){return this.uni.vel.value}cross(e,[t,n],r){let i=this.uni.vel.value,a=this.uni.off.value,o=this.seeds,s=i.dot(n)*e,c=this.streaks.geometry.instanceCount*4;if(s<=0)return;let{x:l,y:u,z:d}=x7,f=(e,t)=>e-Math.floor(e/t)*t;for(let p=0;p<c;p+=4){let c=S7.x+f(o[p]*l+a.x,l),m=S7.y+f(o[p+1]*u+a.y,u),h=S7.z+f(o[p+2]*d+a.z,d),g=(c-t.x)*n.x+(m-t.y)*n.y+(h-t.z)*n.z;if(g<0||g>s)continue;let _=g/s*e;r(c-i.x*_,m-i.y*_,h-i.z*_,o[p+3])}}update(e,t,n,r,i=null){if(this.snow.vel.value.set(.9,-1.5,-n),this.snow.off.value.set(.9*e%x7.x,-(1.5*e%x7.y),-(t%x7.z)),this.uni.vel.value.set(b7,-8.6,-n),this.uni.off.value.set(b7*e%x7.x,-(y7*e%x7.y),-(t%x7.z)),i){let t=Math.min(Math.max(e-this.last,0),.05),n=w7.fromArray(i.q).invert(),r=(e,t)=>(e%t+t)%t;for(let[e,a,o,s]of[[0,b7,y7,this.uni],[1,.9,1.5,this.snow]]){let c=s.vel.value.set(-i.v[0],-o-i.v[1],-i.v[2]).applyQuaternion(n);c.x+=a;let l=this.gone[e].addScaledVector(c,t);l.set(r(l.x,x7.x),r(l.y,x7.y),r(l.z,x7.z)),s.off.value.copy(l)}}else this.gone[0].copy(this.uni.off.value),this.gone[1].copy(this.snow.off.value);let a=Math.min(Math.max(e-this.last,0),.05),o=this.at0.array,s=this.last===0;this.last=e;for(let e=0;e<this.m;e++){if(this.life[e]+=a*this.rate[e],this.life[e]>=1||s){s||(this.life[e]%=1);let n=r((T7()-.5)*6.4,t+2.8+24*T7()**1.4);o.set([n.x,n.y,n.z,Math.floor(T7()*900)],e*4)}o[e*4+3]=Math.floor(o[e*4+3])+Math.min(this.life[e],.999)}this.at0.needsUpdate=!0}};function t9(e){let t=new Map,n=new Map,r=e.clone();return n9(e,r,function(e,r){t.set(r,e),n.set(e,r)}),r.traverse(function(e){if(!e.isSkinnedMesh)return;let r=e,i=t.get(e),a=i.skeleton.bones;r.skeleton=i.skeleton.clone(),r.bindMatrix.copy(i.bindMatrix),r.skeleton.bones=a.map(function(e){return n.get(e)}),r.bind(r.skeleton,r.bindMatrix)}),r}function n9(e,t,n){n(e,t);for(let r=0;r<e.children.length;r++)n9(e.children[r],t.children[r],n)}var r9=class extends xm{constructor(e){super(e),this.dracoLoader=null,this.ktx2Loader=null,this.meshoptDecoder=null,this.pluginCallbacks=[],this.register(function(e){return new l9(e)}),this.register(function(e){return new u9(e)}),this.register(function(e){return new d9(e)}),this.register(function(e){return new b9(e)}),this.register(function(e){return new x9(e)}),this.register(function(e){return new S9(e)}),this.register(function(e){return new p9(e)}),this.register(function(e){return new m9(e)}),this.register(function(e){return new h9(e)}),this.register(function(e){return new g9(e)}),this.register(function(e){return new c9(e)}),this.register(function(e){return new _9(e)}),this.register(function(e){return new f9(e)}),this.register(function(e){return new y9(e)}),this.register(function(e){return new v9(e)}),this.register(function(e){return new o9(e)}),this.register(function(e){return new C9(e,Z.EXT_MESHOPT_COMPRESSION)}),this.register(function(e){return new C9(e,Z.KHR_MESHOPT_COMPRESSION)}),this.register(function(e){return new w9(e)})}load(e,t,n,r){let i=this,a;if(this.resourcePath!==``)a=this.resourcePath;else if(this.path!==``){let t=xh.extractUrlBase(e);a=xh.resolveURL(t,this.path)}else a=xh.extractUrlBase(e);this.manager.itemStart(e);let o=function(t){r?r(t):console.error(t),i.manager.itemError(e),i.manager.itemEnd(e)},s=new wm(this.manager);s.setPriority(this.priority),s.setCache(this.cache),s.setPath(this.path),s.setResponseType(`arraybuffer`),s.setRequestHeader(this.requestHeader),s.setWithCredentials(this.withCredentials),s.load(e,function(n){try{i.parse(n,a,function(n){t(n),i.manager.itemEnd(e)},o)}catch(e){o(e)}},n,o)}setDRACOLoader(e){return this.dracoLoader=e,this}setKTX2Loader(e){return this.ktx2Loader=e,this}setMeshoptDecoder(e){return this.meshoptDecoder=e,this}register(e){return this.pluginCallbacks.indexOf(e)===-1&&this.pluginCallbacks.push(e),this}unregister(e){return this.pluginCallbacks.indexOf(e)!==-1&&this.pluginCallbacks.splice(this.pluginCallbacks.indexOf(e),1),this}parse(e,t,n,r){let i,a={},o={},s=new TextDecoder;if(typeof e==`string`)i=JSON.parse(e);else if(e instanceof ArrayBuffer){if(s.decode(new Uint8Array(e,0,4))===T9){try{a[Z.KHR_BINARY_GLTF]=new tS(e)}catch(e){r&&r(e);return}i=JSON.parse(a[Z.KHR_BINARY_GLTF].content)}else i=JSON.parse(s.decode(e))}else i=e;if(i.asset===void 0||i.asset.version[0]<2){r&&r(Error(`THREE.GLTFLoader: Unsupported asset. glTF versions >=2.0 are supported.`));return}let c=new eC(i,{path:t||this.resourcePath||``,crossOrigin:this.crossOrigin,priority:this.priority,cache:this.cache,withCredentials:this.withCredentials,requestHeader:this.requestHeader,manager:this.manager,ktx2Loader:this.ktx2Loader,meshoptDecoder:this.meshoptDecoder});c.fileLoader.setRequestHeader(this.requestHeader);for(let e=0;e<this.pluginCallbacks.length;e++){let t=this.pluginCallbacks[e](c);t.name||console.error(`THREE.GLTFLoader: Invalid plugin found: missing name`),o[t.name]=t,a[t.name]=!0}if(i.extensionsUsed)for(let e=0;e<i.extensionsUsed.length;++e){let t=i.extensionsUsed[e],n=i.extensionsRequired||[];switch(t){case Z.KHR_MATERIALS_UNLIT:a[t]=new s9;break;case Z.KHR_DRACO_MESH_COMPRESSION:a[t]=new nS(i,this.dracoLoader);break;case Z.KHR_TEXTURE_TRANSFORM:a[t]=new rS;break;case Z.KHR_MESH_QUANTIZATION:a[t]=new iS;break;default:n.indexOf(t)>=0&&o[t]===void 0&&console.warn(`THREE.GLTFLoader: Unknown extension "`+t+`".`)}}c.setExtensions(a),c.setPlugins(o),c.parse(n,r)}parseAsync(e,t){let n=this;return new Promise(function(r,i){n.parse(e,t,r,i)})}};function i9(){let e={};return{get:function(t){return e[t]},add:function(t,n){e[t]=n},remove:function(t){delete e[t]},removeAll:function(){e={}}}}function a9(e,t,n){let r=e.json.materials[t];return r.extensions&&r.extensions[n]?r.extensions[n]:null}var Z={KHR_BINARY_GLTF:`KHR_binary_glTF`,KHR_DRACO_MESH_COMPRESSION:`KHR_draco_mesh_compression`,KHR_LIGHTS_PUNCTUAL:`KHR_lights_punctual`,KHR_MATERIALS_CLEARCOAT:`KHR_materials_clearcoat`,KHR_MATERIALS_DIFFUSE_ROUGHNESS:`KHR_materials_diffuse_roughness`,KHR_MATERIALS_DISPERSION:`KHR_materials_dispersion`,KHR_MATERIALS_IOR:`KHR_materials_ior`,KHR_MATERIALS_SHEEN:`KHR_materials_sheen`,KHR_MATERIALS_SPECULAR:`KHR_materials_specular`,KHR_MATERIALS_TRANSMISSION:`KHR_materials_transmission`,KHR_MATERIALS_IRIDESCENCE:`KHR_materials_iridescence`,KHR_MATERIALS_ANISOTROPY:`KHR_materials_anisotropy`,KHR_MATERIALS_UNLIT:`KHR_materials_unlit`,KHR_MATERIALS_VOLUME:`KHR_materials_volume`,KHR_TEXTURE_BASISU:`KHR_texture_basisu`,KHR_TEXTURE_TRANSFORM:`KHR_texture_transform`,KHR_MESH_QUANTIZATION:`KHR_mesh_quantization`,KHR_MATERIALS_EMISSIVE_STRENGTH:`KHR_materials_emissive_strength`,EXT_MATERIALS_BUMP:`EXT_materials_bump`,EXT_TEXTURE_WEBP:`EXT_texture_webp`,EXT_TEXTURE_AVIF:`EXT_texture_avif`,EXT_MESHOPT_COMPRESSION:`EXT_meshopt_compression`,KHR_MESHOPT_COMPRESSION:`KHR_meshopt_compression`,EXT_MESH_GPU_INSTANCING:`EXT_mesh_gpu_instancing`},o9=class{constructor(e){this.parser=e,this.name=Z.KHR_LIGHTS_PUNCTUAL,this.cache={refs:{},uses:{}}}_markDefs(){let e=this.parser,t=this.parser.json.nodes||[];for(let n=0,r=t.length;n<r;n++){let r=t[n];r.extensions&&r.extensions[this.name]&&r.extensions[this.name].light!==void 0&&e._addNodeRef(this.cache,r.extensions[this.name].light)}}_loadLight(e){let t=this.parser,n=`light:`+e,r=t.cache.get(n);if(r)return r;let i=t.json,a=((i.extensions&&i.extensions[this.name]||{}).lights||[])[e],o,s=new q(0xffffff);a.color!==void 0&&s.setRGB(a.color[0],a.color[1],a.color[2],bt);let c=a.range===void 0?0:a.range;switch(a.type){case`directional`:(o=new bh(s)).target.position.set(0,0,-1),o.add(o.target);break;case`point`:o=new _h(s),o.distance=c;break;case`spot`:o=new hh(s),o.distance=c,a.spot=a.spot||{},a.spot.innerConeAngle=a.spot.innerConeAngle===void 0?0:a.spot.innerConeAngle,a.spot.outerConeAngle=a.spot.outerConeAngle===void 0?Math.PI/4:a.spot.outerConeAngle,o.angle=a.spot.outerConeAngle,o.penumbra=1-a.spot.innerConeAngle/a.spot.outerConeAngle,o.target.position.set(0,0,-1),o.add(o.target);break;default:throw Error(`THREE.GLTFLoader: Unexpected light type: `+a.type)}return o.position.set(0,0,0),yS(o,a),a.intensity!==void 0&&(o.intensity=a.intensity),o.name=t.createUniqueName(a.name||`light_`+e),r=Promise.resolve(o),t.cache.add(n,r),r}getDependency(e,t){if(e===`light`)return this._loadLight(t)}createNodeAttachment(e){let t=this,n=this.parser,r=n.json.nodes[e],i=(r.extensions&&r.extensions[this.name]||{}).light;return i===void 0?null:this._loadLight(i).then(function(e){return n._getNodeRef(t.cache,i,e)})}},s9=class{constructor(){this.name=Z.KHR_MATERIALS_UNLIT}getMaterialType(){return gs}extendParams(e,t,n){let r=[];e.color=new q(1,1,1),e.opacity=1;let i=t.pbrMetallicRoughness;if(i){if(Array.isArray(i.baseColorFactor)){let t=i.baseColorFactor;e.color.setRGB(t[0],t[1],t[2],bt),e.opacity=t[3]}i.baseColorTexture!==void 0&&r.push(n.assignTexture(e,`map`,i.baseColorTexture,yt))}return Promise.all(r)}},c9=class{constructor(e){this.parser=e,this.name=Z.KHR_MATERIALS_EMISSIVE_STRENGTH}extendMaterialParams(e,t){let n=a9(this.parser,e,this.name);return n===null||n.emissiveStrength!==void 0&&(t.emissiveIntensity=n.emissiveStrength),Promise.resolve()}},l9=class{constructor(e){this.parser=e,this.name=Z.KHR_MATERIALS_CLEARCOAT}getMaterialType(e){return a9(this.parser,e,this.name)===null?null:hp}extendMaterialParams(e,t){let n=a9(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];if(n.clearcoatFactor!==void 0&&(t.clearcoat=n.clearcoatFactor),n.clearcoatTexture!==void 0&&r.push(this.parser.assignTexture(t,`clearcoatMap`,n.clearcoatTexture)),n.clearcoatRoughnessFactor!==void 0&&(t.clearcoatRoughness=n.clearcoatRoughnessFactor),n.clearcoatRoughnessTexture!==void 0&&r.push(this.parser.assignTexture(t,`clearcoatRoughnessMap`,n.clearcoatRoughnessTexture)),n.clearcoatNormalTexture!==void 0&&(r.push(this.parser.assignTexture(t,`clearcoatNormalMap`,n.clearcoatNormalTexture)),n.clearcoatNormalTexture.scale!==void 0)){let e=n.clearcoatNormalTexture.scale;t.clearcoatNormalScale=new H(e,e)}return Promise.all(r)}},u9=class{constructor(e){this.parser=e,this.name=Z.KHR_MATERIALS_DIFFUSE_ROUGHNESS}getMaterialType(e){return a9(this.parser,e,this.name)===null?null:hp}extendMaterialParams(e,t){let n=a9(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];return t.diffuseRoughness=n.diffuseRoughnessFactor===void 0?0:n.diffuseRoughnessFactor,n.diffuseRoughnessTexture!==void 0&&r.push(this.parser.assignTexture(t,`diffuseRoughnessMap`,n.diffuseRoughnessTexture)),Promise.all(r)}},d9=class{constructor(e){this.parser=e,this.name=Z.KHR_MATERIALS_DISPERSION}getMaterialType(e){return a9(this.parser,e,this.name)===null?null:hp}extendMaterialParams(e,t){let n=a9(this.parser,e,this.name);return n===null||(t.dispersion=n.dispersion===void 0?0:n.dispersion),Promise.resolve()}},f9=class{constructor(e){this.parser=e,this.name=Z.KHR_MATERIALS_IRIDESCENCE}getMaterialType(e){return a9(this.parser,e,this.name)===null?null:hp}extendMaterialParams(e,t){let n=a9(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];return n.iridescenceFactor!==void 0&&(t.iridescence=n.iridescenceFactor),n.iridescenceTexture!==void 0&&r.push(this.parser.assignTexture(t,`iridescenceMap`,n.iridescenceTexture)),n.iridescenceIor!==void 0&&(t.iridescenceIOR=n.iridescenceIor),n.iridescenceThicknessMinimum!==void 0&&(t.iridescenceThicknessMinimum=n.iridescenceThicknessMinimum),n.iridescenceThicknessMaximum!==void 0&&(t.iridescenceThicknessMaximum=n.iridescenceThicknessMaximum),n.iridescenceThicknessTexture!==void 0&&r.push(this.parser.assignTexture(t,`iridescenceThicknessMap`,n.iridescenceThicknessTexture)),Promise.all(r)}},p9=class{constructor(e){this.parser=e,this.name=Z.KHR_MATERIALS_SHEEN}getMaterialType(e){return a9(this.parser,e,this.name)===null?null:hp}extendMaterialParams(e,t){let n=a9(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];if(t.sheenColor=new q(0,0,0),t.sheenRoughness=0,t.sheen=1,n.sheenColorFactor!==void 0){let e=n.sheenColorFactor;t.sheenColor.setRGB(e[0],e[1],e[2],bt)}return n.sheenRoughnessFactor!==void 0&&(t.sheenRoughness=n.sheenRoughnessFactor),n.sheenColorTexture!==void 0&&r.push(this.parser.assignTexture(t,`sheenColorMap`,n.sheenColorTexture,yt)),n.sheenRoughnessTexture!==void 0&&r.push(this.parser.assignTexture(t,`sheenRoughnessMap`,n.sheenRoughnessTexture)),Promise.all(r)}},m9=class{constructor(e){this.parser=e,this.name=Z.KHR_MATERIALS_TRANSMISSION}getMaterialType(e){return a9(this.parser,e,this.name)===null?null:hp}extendMaterialParams(e,t){let n=a9(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];return n.transmissionFactor!==void 0&&(t.transmission=n.transmissionFactor),n.transmissionTexture!==void 0&&r.push(this.parser.assignTexture(t,`transmissionMap`,n.transmissionTexture)),Promise.all(r)}},h9=class{constructor(e){this.parser=e,this.name=Z.KHR_MATERIALS_VOLUME}getMaterialType(e){return a9(this.parser,e,this.name)===null?null:hp}extendMaterialParams(e,t){let n=a9(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];t.thickness=n.thicknessFactor===void 0?0:n.thicknessFactor,n.thicknessTexture!==void 0&&r.push(this.parser.assignTexture(t,`thicknessMap`,n.thicknessTexture)),t.attenuationDistance=n.attenuationDistance||1/0;let i=n.attenuationColor||[1,1,1];return t.attenuationColor=new q().setRGB(i[0],i[1],i[2],bt),Promise.all(r)}},g9=class{constructor(e){this.parser=e,this.name=Z.KHR_MATERIALS_IOR}getMaterialType(e){return a9(this.parser,e,this.name)===null?null:hp}extendMaterialParams(e,t){let n=a9(this.parser,e,this.name);return n===null||(t.ior=n.ior===void 0?1.5:n.ior,t.ior===0&&(t.ior=1e3)),Promise.resolve()}},_9=class{constructor(e){this.parser=e,this.name=Z.KHR_MATERIALS_SPECULAR}getMaterialType(e){return a9(this.parser,e,this.name)===null?null:hp}extendMaterialParams(e,t){let n=a9(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];t.specularIntensity=n.specularFactor===void 0?1:n.specularFactor,n.specularTexture!==void 0&&r.push(this.parser.assignTexture(t,`specularIntensityMap`,n.specularTexture));let i=n.specularColorFactor||[1,1,1];return t.specularColor=new q().setRGB(i[0],i[1],i[2],bt),n.specularColorTexture!==void 0&&r.push(this.parser.assignTexture(t,`specularColorMap`,n.specularColorTexture,yt)),Promise.all(r)}},v9=class{constructor(e){this.parser=e,this.name=Z.EXT_MATERIALS_BUMP}getMaterialType(e){return a9(this.parser,e,this.name)===null?null:hp}extendMaterialParams(e,t){let n=a9(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];return t.bumpScale=n.bumpFactor===void 0?1:n.bumpFactor,n.bumpTexture!==void 0&&r.push(this.parser.assignTexture(t,`bumpMap`,n.bumpTexture)),Promise.all(r)}},y9=class{constructor(e){this.parser=e,this.name=Z.KHR_MATERIALS_ANISOTROPY}getMaterialType(e){return a9(this.parser,e,this.name)===null?null:hp}extendMaterialParams(e,t){let n=a9(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];return n.anisotropyStrength!==void 0&&(t.anisotropy=n.anisotropyStrength),n.anisotropyRotation!==void 0&&(t.anisotropyRotation=n.anisotropyRotation),n.anisotropyTexture!==void 0&&r.push(this.parser.assignTexture(t,`anisotropyMap`,n.anisotropyTexture)),Promise.all(r)}},b9=class{constructor(e){this.parser=e,this.name=Z.KHR_TEXTURE_BASISU}loadTexture(e){let t=this.parser,n=t.json,r=n.textures[e];if(!r.extensions||!r.extensions[this.name])return null;let i=r.extensions[this.name],a=t.options.ktx2Loader;if(!a){if(n.extensionsRequired&&n.extensionsRequired.indexOf(this.name)>=0)throw Error(`THREE.GLTFLoader: setKTX2Loader must be called before loading KTX2 textures`);return null}return t.loadTextureImage(e,i.source,a)}},x9=class{constructor(e){this.parser=e,this.name=Z.EXT_TEXTURE_WEBP}loadTexture(e){let t=this.name,n=this.parser,r=n.json,i=r.textures[e];if(!i.extensions||!i.extensions[t])return null;let a=i.extensions[t],o=r.images[a.source],s=n.textureLoader;if(o.uri){let e=n.options.manager.getHandler(o.uri);e!==null&&(s=e)}return n.loadTextureImage(e,a.source,s)}},S9=class{constructor(e){this.parser=e,this.name=Z.EXT_TEXTURE_AVIF}loadTexture(e){let t=this.name,n=this.parser,r=n.json,i=r.textures[e];if(!i.extensions||!i.extensions[t])return null;let a=i.extensions[t],o=r.images[a.source],s=n.textureLoader;if(o.uri){let e=n.options.manager.getHandler(o.uri);e!==null&&(s=e)}return n.loadTextureImage(e,a.source,s)}},C9=class{constructor(e,t){this.name=t,this.parser=e}loadBufferView(e){let t=this.parser.json,n=t.bufferViews[e];if(n.extensions&&n.extensions[this.name]){let e=n.extensions[this.name],r=this.parser.getDependency(`buffer`,e.buffer),i=this.parser.options.meshoptDecoder;if(!i||!i.supported){if(t.extensionsRequired&&t.extensionsRequired.indexOf(this.name)>=0)throw Error(`THREE.GLTFLoader: setMeshoptDecoder must be called before loading compressed files`);return null}return r.then(function(t){let n=e.byteOffset||0,r=e.byteLength||0,a=e.count,o=e.byteStride,s=new Uint8Array(t,n,r);return i.decodeGltfBufferAsync?i.decodeGltfBufferAsync(a,o,s,e.mode,e.filter).then(function(e){return e.buffer}):i.ready.then(function(){let t=new ArrayBuffer(a*o);return i.decodeGltfBuffer(new Uint8Array(t),a,o,s,e.mode,e.filter),t})})}return null}},w9=class{constructor(e){this.name=Z.EXT_MESH_GPU_INSTANCING,this.parser=e}createNodeMesh(e){let t=this.parser.json,n=t.nodes[e];if(!n.extensions||!n.extensions[this.name]||n.mesh===void 0)return null;let r=t.meshes[n.mesh];for(let e of r.primitives)if(e.mode!==cS.TRIANGLES&&e.mode!==cS.TRIANGLE_STRIP&&e.mode!==cS.TRIANGLE_FAN&&e.mode!==void 0)return null;let i=n.extensions[this.name].attributes,a=[],o={};for(let e in i)a.push(this.parser.getDependency(`accessor`,i[e]).then(t=>(o[e]=t,o[e])));return a.length<1?null:(a.push(this.parser.createNodeMesh(e)),Promise.all(a).then(e=>{let t=e.pop(),n=t.isGroup?t.children:[t],r=e[0].count,i=[];for(let e of n){let t=new K,n=new U,a=new wn,s=new U(1,1,1),c=new ol(e.geometry,e.material,r);for(let e=0;e<r;e++)o.TRANSLATION&&n.fromBufferAttribute(o.TRANSLATION,e),o.ROTATION&&a.fromBufferAttribute(o.ROTATION,e),o.SCALE&&s.fromBufferAttribute(o.SCALE,e),c.setMatrixAt(e,t.compose(n,a,s));let l=null;for(let e in o)if(e===`_COLOR_0`){let t=o[e];c.instanceColor=new Tc(t.array,t.itemSize,t.normalized)}else if(e!==`TRANSLATION`&&e!==`ROTATION`&&e!==`SCALE`){if(l===null){let e=c.geometry;l=new es,l.name=e.name;for(let t in e.attributes)l.setAttribute(t,e.attributes[t]);for(let t in e.morphAttributes)l.morphAttributes[t]=e.morphAttributes[t];e.index!==null&&l.setIndex(e.index),l.morphTargetsRelative=e.morphTargetsRelative;for(let t of e.groups)l.addGroup(t.start,t.count,t.materialIndex);e.boundingBox!==null&&(l.boundingBox=e.boundingBox.clone()),e.boundingSphere!==null&&(l.boundingSphere=e.boundingSphere.clone()),l.drawRange.start=e.drawRange.start,l.drawRange.count=e.drawRange.count,l.userData=Object.assign({},e.userData),c.geometry=l}let t=o[e];l.setAttribute(e,new Tc(t.array,t.itemSize,t.normalized))}yi.prototype.copy.call(c,e),this.parser.assignFinalMaterial(c),i.push(c)}return t.isGroup?(t.clear(),t.add(...i),t):i[0]}))}},T9=`glTF`,E9=12,eS={JSON:0x4e4f534a,BIN:5130562},tS=class{constructor(e){this.name=Z.KHR_BINARY_GLTF,this.content=null,this.body=null;let t=new DataView(e,0,E9),n=new TextDecoder;if(this.header={magic:n.decode(new Uint8Array(e.slice(0,4))),version:t.getUint32(4,!0),length:t.getUint32(8,!0)},this.header.magic!==T9)throw Error(`THREE.GLTFLoader: Unsupported glTF-Binary header.`);if(this.header.version<2)throw Error(`THREE.GLTFLoader: Legacy binary file detected.`);let r=this.header.length-E9,i=new DataView(e,E9),a=0;for(;a<r;){let t=i.getUint32(a,!0);a+=4;let r=i.getUint32(a,!0);if(a+=4,r===eS.JSON){let r=new Uint8Array(e,E9+a,t);this.content=n.decode(r)}else if(r===eS.BIN){let n=E9+a;this.body=e.slice(n,n+t)}a+=t}if(this.content===null)throw Error(`THREE.GLTFLoader: JSON content not found.`)}},nS=class{constructor(e,t){if(!t)throw Error(`THREE.GLTFLoader: No DRACOLoader instance provided.`);this.name=Z.KHR_DRACO_MESH_COMPRESSION,this.json=e,this.dracoLoader=t,this.dracoLoader.preload()}decodePrimitive(e,t){let n=this.json,r=this.dracoLoader,i=e.extensions[this.name].bufferView,a=e.extensions[this.name].attributes,o={},s={},c={};for(let e in a){let t=pS[e]||e.toLowerCase();o[t]=a[e]}for(let t in e.attributes){let r=pS[t]||t.toLowerCase();if(a[t]!==void 0){let i=n.accessors[e.attributes[t]];c[r]=lS[i.componentType].name,s[r]=i.normalized===!0}}return t.getDependency(`bufferView`,i).then(function(e){return new Promise(function(t,n){r.decodeDracoFile(e,function(e){for(let t in e.attributes){let n=e.attributes[t],r=s[t];r!==void 0&&(n.normalized=r)}t(e)},o,c,bt,n)})})}},rS=class{constructor(){this.name=Z.KHR_TEXTURE_TRANSFORM}extendTexture(e,t){if((t.texCoord===void 0||t.texCoord===e.channel)&&t.offset===void 0&&t.rotation===void 0&&t.scale===void 0)return e;if(e=e.clone(),t.texCoord!==void 0&&(e.channel=t.texCoord),t.offset!==void 0&&e.offset.fromArray(t.offset),t.rotation!==void 0&&(e.rotation=t.rotation),t.scale!==void 0&&e.repeat.fromArray(t.scale),t.rotation!==void 0){let t=Math.cos(e.rotation),n=Math.sin(e.rotation);e.matrix.set(e.repeat.x*t,e.repeat.y*n,e.offset.x,-e.repeat.x*n,e.repeat.y*t,e.offset.y,0,0,1),e.matrixAutoUpdate=!1}return e.needsUpdate=!0,e}},iS=class{constructor(){this.name=Z.KHR_MESH_QUANTIZATION}},aS=class extends wp{constructor(e,t,n,r){super(e,t,n,r)}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,r=this.valueSize,i=e*r*3+r;for(let e=0;e!==r;e++)t[e]=n[i+e];return t}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=o*2,c=o*3,l=r-t,u=(n-t)/l,d=u*u,f=d*u,p=e*c,m=p-c,h=-2*f+3*d,g=f-d,_=1-h,v=g-d+u;for(let e=0;e!==o;e++){let t=a[m+e+o],n=a[m+e+s]*l,r=a[p+e+o],c=a[p+e]*l;i[e]=_*t+v*n+h*r+g*c}return i}},oS=new wn,sS=class extends aS{interpolate_(e,t,n,r){let i=super.interpolate_(e,t,n,r);return oS.fromArray(i).normalize().toArray(i),i}},cS={FLOAT:5126,FLOAT_MAT3:35675,FLOAT_MAT4:35676,FLOAT_VEC2:35664,FLOAT_VEC3:35665,FLOAT_VEC4:35666,LINEAR:9729,REPEAT:10497,SAMPLER_2D:35678,POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6,UNSIGNED_BYTE:5121,UNSIGNED_SHORT:5123},lS={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},uS={9728:d,9729:m,9984:f,9985:h,9986:p,9987:g},dS={33071:l,33648:u,10497:c},fS={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16},pS={POSITION:`position`,NORMAL:`normal`,TANGENT:`tangent`,TEXCOORD_0:`uv`,TEXCOORD_1:`uv1`,TEXCOORD_2:`uv2`,TEXCOORD_3:`uv3`,COLOR_0:`color`,WEIGHTS_0:`skinWeight`,JOINTS_0:`skinIndex`},mS={scale:`scale`,translation:`position`,rotation:`quaternion`,weights:`morphTargetInfluences`},hS={CUBICSPLINE:void 0,LINEAR:R,STEP:L},gS={OPAQUE:`OPAQUE`,MASK:`MASK`,BLEND:`BLEND`};function _S(e){return e.DefaultMaterial===void 0&&(e.DefaultMaterial=new mp({color:0xffffff,emissive:0,metalness:1,roughness:1,transparent:!1,depthTest:!0,side:0})),e.DefaultMaterial}function vS(e,t,n){for(let r in n.extensions)e[r]===void 0&&(t.userData.gltfExtensions=t.userData.gltfExtensions||{},t.userData.gltfExtensions[r]=n.extensions[r])}function yS(e,t){t.extras!==void 0&&(typeof t.extras==`object`?Object.assign(e.userData,t.extras):console.warn(`THREE.GLTFLoader: Ignoring primitive type .extras, `+t.extras))}function bS(e,t,n){let r=!1,i=!1,a=!1;for(let e=0,n=t.length;e<n;e++){let n=t[e];if(n.POSITION!==void 0&&(r=!0),n.NORMAL!==void 0&&(i=!0),n.COLOR_0!==void 0&&(a=!0),r&&i&&a)break}if(!r&&!i&&!a)return Promise.resolve(e);let o=[],s=[],c=[];for(let l=0,u=t.length;l<u;l++){let u=t[l];if(r){let t=u.POSITION===void 0?e.attributes.position:n.getDependency(`accessor`,u.POSITION);o.push(t)}if(i){let t=u.NORMAL===void 0?e.attributes.normal:n.getDependency(`accessor`,u.NORMAL);s.push(t)}if(a){let t=u.COLOR_0===void 0?e.attributes.color:n.getDependency(`accessor`,u.COLOR_0);c.push(t)}}return Promise.all([Promise.all(o),Promise.all(s),Promise.all(c)]).then(function(t){let n=t[0],o=t[1],s=t[2];return r&&(e.morphAttributes.position=n),i&&(e.morphAttributes.normal=o),a&&(e.morphAttributes.color=s),e.morphTargetsRelative=!0,e})}function xS(e,t){if(e.updateMorphTargets(),t.weights!==void 0)for(let n=0,r=t.weights.length;n<r;n++)e.morphTargetInfluences[n]=t.weights[n];if(t.extras&&Array.isArray(t.extras.targetNames)){let n=t.extras.targetNames;if(e.morphTargetInfluences.length===n.length){e.morphTargetDictionary={};for(let t=0,r=n.length;t<r;t++)e.morphTargetDictionary[n[t]]=t}else console.warn(`THREE.GLTFLoader: Invalid extras.targetNames length. Ignoring names.`)}}function SS(e){let t,n=e.extensions&&e.extensions[Z.KHR_DRACO_MESH_COMPRESSION];if(t=n?`draco:`+n.bufferView+`:`+n.indices+`:`+CS(n.attributes):e.indices+`:`+CS(e.attributes)+`:`+e.mode,e.targets!==void 0)for(let n=0,r=e.targets.length;n<r;n++)t+=`:`+CS(e.targets[n]);return t}function CS(e){let t=``,n=Object.keys(e).sort();for(let r=0,i=n.length;r<i;r++)t+=n[r]+`:`+e[n[r]]+`;`;return t}function wS(e){switch(e){case Int8Array:return 1/127;case Uint8Array:return 1/255;case Int16Array:return 1/32767;case Uint16Array:return 1/65535;default:throw Error(`THREE.GLTFLoader: Unsupported normalized accessor component type.`)}}function TS(e){return e.search(/\.jpe?g($|\?)/i)>0||e.search(/^data\:image\/jpeg/)===0?`image/jpeg`:e.search(/\.webp($|\?)/i)>0||e.search(/^data\:image\/webp/)===0?`image/webp`:e.search(/\.ktx2($|\?)/i)>0||e.search(/^data\:image\/ktx2/)===0?`image/ktx2`:`image/png`}var ES=new K,eC=class{constructor(e={},t={}){this.json=e,this.extensions={},this.plugins={},this.options=t,this.cache=new i9,this.associations=new Map,this.primitiveCache={},this.nodeCache={},this.meshCache={refs:{},uses:{}},this.cameraCache={refs:{},uses:{}},this.lightCache={refs:{},uses:{}},this.sourceCache={},this.textureCache={},this.nodeNamesUsed=new Map;let n=!1,r=-1,i=!1,a=-1;if(typeof navigator<`u`&&navigator.userAgent!==void 0){let e=navigator.userAgent;n=/^((?!chrome|android).)*safari/i.test(e)===!0;let t=e.match(/Version\/(\d+)/);r=n&&t?parseInt(t[1],10):-1,i=e.indexOf(`Firefox`)>-1,a=i?e.match(/Firefox\/([0-9]+)\./)[1]:-1}typeof createImageBitmap>`u`||n&&r<17||i&&a<98?(this.textureLoader=new eh(this.options.manager),this.textureLoader.setPriority(this.options.priority),this.textureLoader.setCache(this.options.cache)):(this.textureLoader=new wh(this.options.manager),this.textureLoader.setPriority(this.options.priority),this.textureLoader.setCache(this.options.cache)),this.textureLoader.setCrossOrigin(this.options.crossOrigin),this.textureLoader.setWithCredentials(this.options.withCredentials),this.textureLoader.setRequestHeader(this.options.requestHeader),this.fileLoader=new wm(this.options.manager),this.fileLoader.setPriority(this.options.priority),this.fileLoader.setCache(this.options.cache),this.fileLoader.setResponseType(`arraybuffer`),(this.options.withCredentials||this.options.crossOrigin===`use-credentials`)&&this.fileLoader.setWithCredentials(!0)}setExtensions(e){this.extensions=e}setPlugins(e){this.plugins=e}parse(e,t){let n=this,r=this.json,i=this.extensions;this.cache.removeAll(),this.nodeCache={},this._invokeAll(function(e){return e._markDefs&&e._markDefs()}),Promise.all(this._invokeAll(function(e){return e.beforeRoot&&e.beforeRoot()})).then(function(){return Promise.all([n.getDependencies(`scene`),n.getDependencies(`animation`),n.getDependencies(`camera`)])}).then(function(t){let a={scene:t[0][r.scene||0],scenes:t[0],animations:t[1],cameras:t[2],asset:r.asset,parser:n,userData:{}};return vS(i,a,r),yS(a,r),Promise.all(n._invokeAll(function(e){return e.afterRoot&&e.afterRoot(a)})).then(function(){for(let e of a.scenes)e.updateMatrixWorld();e(a)})}).catch(t)}_markDefs(){let e=this.json.nodes||[],t=this.json.skins||[],n=this.json.meshes||[];for(let n=0,r=t.length;n<r;n++){let r=t[n].joints;for(let t=0,n=r.length;t<n;t++)e[r[t]].isBone=!0}for(let t=0,r=e.length;t<r;t++){let r=e[t];r.mesh!==void 0&&(this._addNodeRef(this.meshCache,r.mesh),r.skin!==void 0&&(n[r.mesh].isSkinnedMesh=!0)),r.camera!==void 0&&this._addNodeRef(this.cameraCache,r.camera)}}_addNodeRef(e,t){t!==void 0&&(e.refs[t]===void 0&&(e.refs[t]=e.uses[t]=0),e.refs[t]++)}_getNodeRef(e,t,n){if(e.refs[t]<=1)return n;let r=n.clone(),i=(e,t)=>{let n=this.associations.get(e);n!=null&&this.associations.set(t,n);for(let[n,r]of e.children.entries())i(r,t.children[n])};return i(n,r),r.name+=`_instance_`+e.uses[t]++,r}_invokeOne(e){let t=Object.values(this.plugins);t.push(this);for(let n=0;n<t.length;n++){let r=e(t[n]);if(r)return r}return null}_invokeAll(e){let t=Object.values(this.plugins);t.unshift(this);let n=[];for(let r=0;r<t.length;r++){let i=e(t[r]);i&&n.push(i)}return n}getDependency(e,t){let n=e+`:`+t,r=this.cache.get(n);if(!r){switch(e){case`scene`:r=this.loadScene(t);break;case`node`:r=this._invokeOne(function(e){return e.loadNode&&e.loadNode(t)});break;case`mesh`:r=this._invokeOne(function(e){return e.loadMesh&&e.loadMesh(t)});break;case`accessor`:r=this.loadAccessor(t);break;case`bufferView`:r=this._invokeOne(function(e){return e.loadBufferView&&e.loadBufferView(t)});break;case`buffer`:r=this.loadBuffer(t);break;case`material`:r=this._invokeOne(function(e){return e.loadMaterial&&e.loadMaterial(t)});break;case`texture`:r=this._invokeOne(function(e){return e.loadTexture&&e.loadTexture(t)});break;case`skin`:r=this.loadSkin(t);break;case`animation`:r=this._invokeOne(function(e){return e.loadAnimation&&e.loadAnimation(t)});break;case`camera`:r=this.loadCamera(t);break;default:if(!(r=this._invokeOne(function(n){return n!=this&&n.getDependency&&n.getDependency(e,t)})))throw Error(`Unknown type: `+e)}this.cache.add(n,r)}return r}getDependencies(e){let t=this.cache.get(e);if(!t){let n=this,r=this.json[e+(e===`mesh`?`es`:`s`)]||[];t=Promise.all(r.map(function(t,r){return n.getDependency(e,r)})),this.cache.add(e,t)}return t}loadBuffer(e){let t=this.json.buffers[e],n=this.fileLoader;if(t.type&&t.type!==`arraybuffer`)throw Error(`THREE.GLTFLoader: `+t.type+` buffer type is not supported.`);if(t.uri===void 0&&e===0)return Promise.resolve(this.extensions[Z.KHR_BINARY_GLTF].body);let r=this.options;return new Promise(function(e,i){n.load(xh.resolveURL(t.uri,r.path),e,void 0,function(){i(Error(`THREE.GLTFLoader: Failed to load buffer "`+t.uri+`".`))})})}loadBufferView(e){let t=this.json.bufferViews[e];return this.getDependency(`buffer`,t.buffer).then(function(e){let n=t.byteLength||0,r=t.byteOffset||0;return e.slice(r,r+n)})}loadAccessor(e){let t=this,n=this.json,r=this.json.accessors[e];if(r.bufferView===void 0&&r.sparse===void 0){let e=fS[r.type],t=lS[r.componentType],n=r.normalized===!0,i=new t(r.count*e);return Promise.resolve(new lo(i,e,n))}let i=[];return r.bufferView===void 0?i.push(null):i.push(this.getDependency(`bufferView`,r.bufferView)),r.sparse!==void 0&&(i.push(this.getDependency(`bufferView`,r.sparse.indices.bufferView)),i.push(this.getDependency(`bufferView`,r.sparse.values.bufferView))),Promise.all(i).then(function(e){let i=e[0],a=fS[r.type],o=lS[r.componentType],s=o.BYTES_PER_ELEMENT,c=s*a,l=r.byteOffset||0,u=r.bufferView===void 0?void 0:n.bufferViews[r.bufferView].byteStride,d=r.normalized===!0,f,p;if(u&&u!==c){let e=Math.floor(l/u),n=`InterleavedBuffer:`+r.bufferView+`:`+r.componentType+`:`+e+`:`+r.count,c=t.cache.get(n);c||(f=new o(i,e*u,r.count*u/s),c=new ts(f,u/s),t.cache.add(n,c)),p=new is(c,a,l%u/s,d)}else f=i===null?new o(r.count*a):new o(i,l,r.count*a),p=new lo(f,a,d);if(r.sparse!==void 0){let t=fS.SCALAR,n=lS[r.sparse.indices.componentType],s=r.sparse.indices.byteOffset||0,c=r.sparse.values.byteOffset||0,l=new n(e[1],s,r.sparse.count*t),u=new o(e[2],c,r.sparse.count*a);i!==null&&(p=new lo(p.array.slice(),p.itemSize,p.normalized)),p.normalized=!1;for(let e=0,t=l.length;e<t;e++){let t=l[e];if(p.setX(t,u[e*a]),a>=2&&p.setY(t,u[e*a+1]),a>=3&&p.setZ(t,u[e*a+2]),a>=4&&p.setW(t,u[e*a+3]),a>=5)throw Error(`THREE.GLTFLoader: Unsupported itemSize in sparse BufferAttribute.`)}p.normalized=d}return p})}loadTexture(e){let t=this.json,n=this.options,r=t.textures[e].source,i=t.images[r],a=this.textureLoader;if(i.uri){let e=n.manager.getHandler(i.uri);e!==null&&(a=e)}return this.loadTextureImage(e,r,a)}loadTextureImage(e,t,n){let r=this,i=this.json,a=i.textures[e],o=i.images[t],s=(o.uri||o.bufferView)+`:`+a.sampler;if(this.textureCache[s])return this.textureCache[s];let c=this.loadImageSource(t,n).then(function(t){t.flipY=!1,t.name=a.name||o.name||``,t.name===``&&typeof o.uri==`string`&&o.uri.startsWith(`data:image/`)===!1&&(t.name=o.uri);let n=(i.samplers||{})[a.sampler]||{};return t.magFilter=uS[n.magFilter]||1006,t.minFilter=uS[n.minFilter]||1008,t.wrapS=dS[n.wrapS]||1e3,t.wrapT=dS[n.wrapT]||1e3,t.generateMipmaps=!t.isCompressedTexture&&t.minFilter!==1003&&t.minFilter!==1006,r.associations.set(t,{textures:e}),t}).catch(function(){return null});return this.textureCache[s]=c,c}loadImageSource(e,t){let n=this,r=this.json,i=this.options;if(this.sourceCache[e]!==void 0)return this.sourceCache[e].then(e=>e.clone());let a=r.images[e],o=self.URL||self.webkitURL,s=a.uri||``,c=!1,l;if(t.isKTX2Loader===!0&&a.bufferView!==void 0)l=n.getDependency(`bufferView`,a.bufferView).then(function(e){return new Promise(function(n,r){t.parse(e,n,r)})});else{if(a.bufferView!==void 0)s=n.getDependency(`bufferView`,a.bufferView).then(function(e){c=!0;let t=new Blob([e],{type:a.mimeType});return s=o.createObjectURL(t)});else if(a.uri===void 0)throw Error(`THREE.GLTFLoader: Image `+e+` is missing URI and bufferView`);l=Promise.resolve(s).then(function(e){return new Promise(function(n,r){let a=n;t.isImageBitmapLoader===!0&&(a=function(e){let t=new pr(e);t.needsUpdate=!0,n(t)}),t.load(xh.resolveURL(e,i.path),a,void 0,r)})})}let u=l.then(function(e){return c===!0&&o.revokeObjectURL(s),yS(e,a),e.userData.mimeType=a.mimeType||TS(a.uri),e}).catch(function(e){throw console.error(`THREE.GLTFLoader: Couldn't load texture`,s),e});return this.sourceCache[e]=u,u}assignTexture(e,t,n,r){let i=this;return this.getDependency(`texture`,n.index).then(function(a){if(!a)return null;if(n.texCoord!==void 0&&n.texCoord>0&&(a=a.clone(),a.channel=n.texCoord),i.extensions[Z.KHR_TEXTURE_TRANSFORM]){let e=n.extensions===void 0?void 0:n.extensions[Z.KHR_TEXTURE_TRANSFORM];if(e){let t=i.associations.get(a);a=i.extensions[Z.KHR_TEXTURE_TRANSFORM].extendTexture(a,e),i.associations.set(a,t)}}return r!==void 0&&(a.colorSpace=r),e[t]=a,a})}assignFinalMaterial(e){let t=e.geometry,n=e.material,r=t.attributes.tangent===void 0,i=t.attributes.color!==void 0,a=t.attributes.normal===void 0;if(e.isPoints){let e=`PointsMaterial:`+n.uuid,t=this.cache.get(e);t||(t=new eu,us.prototype.copy.call(t,n),t.color.copy(n.color),t.map=n.map,t.sizeAttenuation=!1,this.cache.add(e,t)),n=t}else if(e.isLine){let e=`LineBasicMaterial:`+n.uuid,t=this.cache.get(e);t||(t=new pl,us.prototype.copy.call(t,n),t.color.copy(n.color),t.map=n.map,this.cache.add(e,t)),n=t}if(r||i||a){let e=`ClonedMaterial:`+n.uuid+`:`;r&&(e+=`derivative-tangents:`),i&&(e+=`vertex-colors:`),a&&(e+=`flat-shading:`);let t=this.cache.get(e);t||(t=n.clone(),i&&(t.vertexColors=!0),a&&(t.flatShading=!0),r&&(t.normalScale&&(t.normalScale.y*=-1),t.clearcoatNormalScale&&(t.clearcoatNormalScale.y*=-1)),this.cache.add(e,t),this.associations.set(t,this.associations.get(n))),n=t}e.material=n}getMaterialType(){return mp}loadMaterial(e){let t=this,n=this.json,r=this.extensions,i=n.materials[e],a,o={},s=i.extensions||{},c=[];if(s[Z.KHR_MATERIALS_UNLIT]){let e=r[Z.KHR_MATERIALS_UNLIT];a=e.getMaterialType(),c.push(e.extendParams(o,i,t))}else{let n=i.pbrMetallicRoughness||{};if(o.color=new q(1,1,1),o.opacity=1,Array.isArray(n.baseColorFactor)){let e=n.baseColorFactor;o.color.setRGB(e[0],e[1],e[2],bt),o.opacity=e[3]}n.baseColorTexture!==void 0&&c.push(t.assignTexture(o,`map`,n.baseColorTexture,yt)),o.metalness=n.metallicFactor===void 0?1:n.metallicFactor,o.roughness=n.roughnessFactor===void 0?1:n.roughnessFactor,n.metallicRoughnessTexture!==void 0&&(c.push(t.assignTexture(o,`metalnessMap`,n.metallicRoughnessTexture)),c.push(t.assignTexture(o,`roughnessMap`,n.metallicRoughnessTexture))),a=this._invokeOne(function(t){return t.getMaterialType&&t.getMaterialType(e)}),c.push(Promise.all(this._invokeAll(function(t){return t.extendMaterialParams&&t.extendMaterialParams(e,o)})))}i.doubleSided===!0&&(o.side=2);let l=i.alphaMode||gS.OPAQUE;if(l===gS.BLEND?(o.transparent=!0,o.depthWrite=!1):(o.transparent=!1,l===gS.MASK&&(o.alphaTest=i.alphaCutoff===void 0?.5:i.alphaCutoff)),i.normalTexture!==void 0&&a!==gs&&(c.push(t.assignTexture(o,`normalMap`,i.normalTexture)),o.normalScale=new H(1,1),i.normalTexture.scale!==void 0)){let e=i.normalTexture.scale;o.normalScale.set(e,e)}if(i.occlusionTexture!==void 0&&a!==gs&&(c.push(t.assignTexture(o,`aoMap`,i.occlusionTexture)),i.occlusionTexture.strength!==void 0&&(o.aoMapIntensity=i.occlusionTexture.strength)),i.emissiveFactor!==void 0&&a!==gs){let e=i.emissiveFactor;o.emissive=new q().setRGB(e[0],e[1],e[2],bt)}return i.emissiveTexture!==void 0&&a!==gs&&c.push(t.assignTexture(o,`emissiveMap`,i.emissiveTexture,yt)),Promise.all(c).then(function(){let n=new a(o);return i.name&&(n.name=i.name),yS(n,i),t.associations.set(n,{materials:e}),i.extensions&&vS(r,n,i),n})}createUniqueName(e){let t=dg.sanitizeNodeName(e||``);if(this.nodeNamesUsed.has(t)){let e=this.nodeNamesUsed.get(t)+1;return this.nodeNamesUsed.set(t,e),t+`_`+e}return this.nodeNamesUsed.set(t,0),t}loadGeometries(e){let t=this,n=this.extensions,r=this.primitiveCache;function i(e){return n[Z.KHR_DRACO_MESH_COMPRESSION].decodePrimitive(e,t).then(function(n){return nC(n,e,t)})}let a=[];for(let n=0,o=e.length;n<o;n++){let o=e[n],s=SS(o),c=r[s];if(c)a.push(c.promise);else{let e;e=o.extensions&&o.extensions[Z.KHR_DRACO_MESH_COMPRESSION]?i(o):nC(new es,o,t),o.mode===cS.TRIANGLE_STRIP?e=e.then(e=>r4(e,1)):o.mode===cS.TRIANGLE_FAN&&(e=e.then(e=>r4(e,2))),r[s]={primitive:o,promise:e},a.push(e)}}return Promise.all(a)}loadMesh(e){let t=this,n=this.json,r=this.extensions,i=n.meshes[e],a=i.primitives,o=[];for(let e=0,t=a.length;e<t;e++){let t=a[e].material===void 0?_S(this.cache):this.getDependency(`material`,a[e].material);o.push(t)}return o.push(t.loadGeometries(a)),Promise.all(o).then(async function(n){let o=n.slice(0,n.length-1),s=n[n.length-1],c=[];for(let n=0,l=s.length;n<l;n++){let l=s[n],u=a[n],d,f=o[n];if(u.mode===cS.TRIANGLES||u.mode===cS.TRIANGLE_STRIP||u.mode===cS.TRIANGLE_FAN||u.mode===void 0){let e=i.isSkinnedMesh===!0,t=l.hasAttribute(`skinIndex`)&&l.hasAttribute(`skinWeight`);e&&t===!1&&console.warn(`THREE.GLTFLoader: Missing skinIndex or skinWeight attributes. Skinning disabled.`),d=e&&t?new yc(l,f):new sc(l,f),d.isSkinnedMesh===!0&&d.normalizeSkinWeights()}else if(u.mode===cS.LINES)d=new Tl(l,f);else if(u.mode===cS.LINE_STRIP)d=new xl(l,f);else if(u.mode===cS.LINE_LOOP)d=new El(l,f);else if(u.mode===cS.POINTS)d=new au(l,f);else throw Error(`THREE.GLTFLoader: Primitive mode unsupported: `+u.mode);Object.keys(d.geometry.morphAttributes).length>0&&xS(d,i),d.name=t.createUniqueName(i.name||`mesh_`+e),yS(d,i),u.extensions&&vS(r,d,u),t.assignFinalMaterial(d),c.push(d)}for(let n=0,r=c.length;n<r;n++)t.associations.set(c[n],{meshes:e,primitives:n});if(c.length===1)return i.extensions&&vS(r,c[0],i),c[0];let l=new bi;i.extensions&&vS(r,l,i),t.associations.set(l,{meshes:e});for(let e=0,t=c.length;e<t;e++)l.add(c[e]);return l})}loadCamera(e){let t,n=this.json.cameras[e],r=n[n.type];if(!r)console.warn(`THREE.GLTFLoader: Missing camera parameters.`);else return n.type===`perspective`?t=new ph(Cn.radToDeg(r.yfov),r.aspectRatio||1,r.znear||1,r.zfar||2e6):n.type===`orthographic`&&(t=new vh(-r.xmag,r.xmag,r.ymag,-r.ymag,r.znear,r.zfar)),n.name&&(t.name=this.createUniqueName(n.name)),yS(t,n),Promise.resolve(t)}loadSkin(e){let t=this.json.skins[e],n=[];for(let e=0,r=t.joints.length;e<r;e++)n.push(this._loadNodeShallow(t.joints[e]));return t.inverseBindMatrices===void 0?n.push(null):n.push(this.getDependency(`accessor`,t.inverseBindMatrices)),Promise.all(n).then(function(e){let n=e.pop(),r=e,i=[],a=[];for(let e=0,o=r.length;e<o;e++){let o=r[e];if(o){i.push(o);let t=new K;n!==null&&t.fromArray(n.array,e*16),a.push(t)}else console.warn(`THREE.GLTFLoader: Joint "%s" could not be found.`,t.joints[e])}return new wc(i,a)})}loadAnimation(e){let t=this.json,n=this,r=t.animations[e],i=r.name?r.name:`animation_`+e,a=[],o=[],s=[],c=[],l=[];for(let e=0,t=r.channels.length;e<t;e++){let t=r.channels[e],n=r.samplers[t.sampler],i=t.target,u=i.node,d=r.parameters===void 0?n.input:r.parameters[n.input],f=r.parameters===void 0?n.output:r.parameters[n.output];i.node!==void 0&&(a.push(this.getDependency(`node`,u)),o.push(this.getDependency(`accessor`,d)),s.push(this.getDependency(`accessor`,f)),c.push(n),l.push(i))}return Promise.all([Promise.all(a),Promise.all(o),Promise.all(s),Promise.all(c),Promise.all(l)]).then(function(e){let t=e[0],a=e[1],o=e[2],s=e[3],c=e[4],l=[];for(let e=0,r=t.length;e<r;e++){let r=t[e],i=a[e],u=o[e],d=s[e],f=c[e];if(r===void 0)continue;r.updateMatrix&&r.updateMatrix();let p=n._createAnimationTracks(r,i,u,d,f);if(p)for(let e=0;e<p.length;e++)l.push(p[e])}let u=new hm(i,void 0,l);return yS(u,r),u})}createNodeMesh(e){let t=this.json,n=this,r=t.nodes[e];return r.mesh===void 0?null:n.getDependency(`mesh`,r.mesh).then(function(e){let t=n._getNodeRef(n.meshCache,r.mesh,e);return r.weights!==void 0&&t.traverse(function(e){if(e.isMesh)for(let t=0,n=r.weights.length;t<n;t++)e.morphTargetInfluences[t]=r.weights[t]}),t})}loadNode(e){let t=this.json,n=this,r=t.nodes[e],i=n._loadNodeShallow(e),a=[],o=r.children||[];for(let e=0,t=o.length;e<t;e++)a.push(n.getDependency(`node`,o[e]));let s=r.skin===void 0?Promise.resolve(null):n.getDependency(`skin`,r.skin);return Promise.all([i,Promise.all(a),s]).then(function(e){let t=e[0],n=e[1],r=e[2];r!==null&&t.traverse(function(e){e.isSkinnedMesh&&e.bind(r,ES)});for(let e=0,r=n.length;e<r;e++)t.add(n[e]);if(t.userData.pivot!==void 0&&n.length>0){let e=t.userData.pivot,r=n[0];t.pivot=new U().fromArray(e),t.position.x-=e[0],t.position.y-=e[1],t.position.z-=e[2],r.position.set(0,0,0),delete t.userData.pivot}return t})}_loadNodeShallow(e){let t=this.json,n=this.extensions,r=this;if(this.nodeCache[e]!==void 0)return this.nodeCache[e];let i=t.nodes[e],a=i.name?r.createUniqueName(i.name):``,o=[],s=r._invokeOne(function(t){return t.createNodeMesh&&t.createNodeMesh(e)});return s&&o.push(s),i.camera!==void 0&&o.push(r.getDependency(`camera`,i.camera).then(function(e){return r._getNodeRef(r.cameraCache,i.camera,e)})),r._invokeAll(function(t){return t.createNodeAttachment&&t.createNodeAttachment(e)}).forEach(function(e){o.push(e)}),this.nodeCache[e]=Promise.all(o).then(function(t){let o;if((o=i.isBone===!0?new bc:t.length>1?new bi:t.length===1?t[0]:new yi)!==t[0])for(let e=0,n=t.length;e<n;e++)o.add(t[e]);if(i.name&&(o.userData.name=i.name,o.name=a),yS(o,i),i.extensions&&vS(n,o,i),i.matrix!==void 0){let e=new K;e.fromArray(i.matrix),o.applyMatrix4(e)}else i.translation!==void 0&&o.position.fromArray(i.translation),i.rotation!==void 0&&o.quaternion.fromArray(i.rotation),i.scale!==void 0&&o.scale.fromArray(i.scale);if(!r.associations.has(o))r.associations.set(o,{});else if(i.mesh!==void 0&&r.meshCache.refs[i.mesh]>1){let e=r.associations.get(o);r.associations.set(o,{...e})}return r.associations.get(o).nodes=e,o}),this.nodeCache[e]}loadScene(e){let t=this.extensions,n=this.json.scenes[e],r=this,i=new bi;n.name&&(i.name=r.createUniqueName(n.name)),yS(i,n),n.extensions&&vS(t,i,n);let a=n.nodes||[],o=[];for(let e=0,t=a.length;e<t;e++)o.push(r.getDependency(`node`,a[e]));return Promise.all(o).then(function(e){for(let t=0,n=e.length;t<n;t++){let n=e[t];n.parent===null?i.add(n):i.add(t9(n))}return r.associations=(e=>{let t=new Map;for(let[e,n]of r.associations)(e instanceof us||e instanceof pr)&&t.set(e,n);return e.traverse(e=>{let n=r.associations.get(e);n!=null&&t.set(e,n)}),t})(i),i})}_createAnimationTracks(e,t,n,r,i){let a=[],o=e.name?e.name:e.uuid,s=[],c;function l(e){e.morphTargetInfluences&&s.push(e.name?e.name:e.uuid)}switch(mS[i.path]===mS.weights?(l(e),e.isGroup&&e.children.forEach(l)):s.push(o),mS[i.path]){case mS.weights:c=um;break;case mS.rotation:c=fm;break;case mS.translation:case mS.scale:c=mm;break;default:c=n.itemSize===1?um:mm}let u=r.interpolation===void 0?R:hS[r.interpolation],d=this._getArrayFromAccessor(n);for(let e=0,n=s.length;e<n;e++){let n=new c(s[e]+`.`+mS[i.path],t.array,d,u);r.interpolation===`CUBICSPLINE`&&this._createCubicSplineTrackInterpolant(n),a.push(n)}return a}_getArrayFromAccessor(e){let t=e.array;if(e.normalized){let e=wS(t.constructor),n=new Float32Array(t.length);for(let r=0,i=t.length;r<i;r++)n[r]=t[r]*e;t=n}return t}_createCubicSplineTrackInterpolant(e){e.createInterpolant=function(e){return new(this instanceof fm?sS:aS)(this.times,this.values,this.getValueSize()/3,e)},e.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline=!0}};function tC(e,t,n){let r=t.attributes,i=new _a;if(r.POSITION!==void 0){let e=n.json.accessors[r.POSITION],t=e.min,a=e.max;if(t!==void 0&&a!==void 0){if(i.set(new U(t[0],t[1],t[2]),new U(a[0],a[1],a[2])),e.normalized){let t=wS(lS[e.componentType]);i.min.multiplyScalar(t),i.max.multiplyScalar(t)}}else{console.warn(`THREE.GLTFLoader: Missing min/max properties for accessor POSITION.`);return}}else return;let a=t.targets;if(a!==void 0){let e=new U,t=new U;for(let r=0,i=a.length;r<i;r++){let i=a[r];if(i.POSITION!==void 0){let r=n.json.accessors[i.POSITION],a=r.min,o=r.max;if(a!==void 0&&o!==void 0){if(t.setX(Math.max(Math.abs(a[0]),Math.abs(o[0]))),t.setY(Math.max(Math.abs(a[1]),Math.abs(o[1]))),t.setZ(Math.max(Math.abs(a[2]),Math.abs(o[2]))),r.normalized){let e=wS(lS[r.componentType]);t.multiplyScalar(e)}e.max(t)}else console.warn(`THREE.GLTFLoader: Missing min/max properties for accessor POSITION.`)}}i.expandByVector(e)}e.boundingBox=i;let o=new _o;i.getCenter(o.center),o.radius=i.min.distanceTo(i.max)/2,e.boundingSphere=o}function nC(e,t,n){let r=t.attributes,i=[];function a(t,r){return n.getDependency(`accessor`,t).then(function(t){e.setAttribute(r,t)})}for(let t in r){let n=pS[t]||t.toLowerCase();n in e.attributes||i.push(a(r[t],n))}if(t.indices!==void 0&&!e.index){let r=n.getDependency(`accessor`,t.indices).then(function(t){e.setIndex(t)});i.push(r)}return rr.workingColorSpace!==`srgb-linear`&&`COLOR_0`in r&&console.warn(`THREE.GLTFLoader: Converting vertex colors from "srgb-linear" to "${rr.workingColorSpace}" not supported.`),yS(e,t),tC(e,t,n),Promise.all(i).then(function(){return t.targets===void 0?e:bS(e,t.targets,n)})}var rC=32,iC=640/rC,aC=2.75,oC=Math.PI*2,sC=280,cC=new q(.3,.33,.34),lC=e=>.2*Math.sin(oC*e/320+.35)+.13*Math.sin(oC*e/160+1.9)+.05*Math.sin(oC*e/80),uC=e=>2.6*Math.sin(oC*e/320+.9)+.75*Math.sin(oC*e/128+2.2),dC=new Float64Array(641),fC=new Float64Array(641);for(let e=0;e<640;e++)dC[e+1]=dC[e]+Math.sin(lC(e+.5)),fC[e+1]=fC[e]+Math.cos(lC(e+.5));function pC(e){let t=Math.floor(e/640),n=e-t*640,r=Math.min(Math.floor(n),639),i=n-r,a=lC(e),o=new U(dC[r]+(dC[r+1]-dC[r])*i+t*dC[640],uC(e),fC[r]+(fC[r+1]-fC[r])*i+t*fC[640]),s=new U(Math.sin(a),uC(e+.5)-uC(e-.5),Math.cos(a)).normalize(),c=(lC(e+1)-lC(e-1))/2,l=new U(Math.cos(a),-c*5.5,-Math.sin(a)).normalize();return{p:o,f:s,l,u:s.clone().cross(l).normalize()}}var mC=(e,t,n=0)=>{let r=e*374761393+t*668265263+n*0x7fffffff|0;return(((r=Math.imul(r^r>>>13,0x4bf19f61))^r>>>16)>>>0)/4294967296};function hC(e,t,n,r=0){let i=Math.floor(e),a=Math.floor(t),o=e-i,s=t-a,c=o*o*(3-2*o),l=s*s*(3-2*s),u=(e,t)=>mC(e,(t%n+n)%n,r);return(u(i,a)*(1-c)+u(i+1,a)*c)*(1-l)+(u(i,a+1)*(1-c)+u(i+1,a+1)*c)*l}var gC=4,_C=Array.from({length:640/gC},(e,t)=>{let n=e=>mC(t,e,501),r=n(0)<.5?1:-1,i=n(1)<.2;return{on:n(2)<.74,x:n(3)<.74?r*(.8+.36*(n(4)-.5)):(n(4)-.5)*4.4,s:(t+.3+.4*n(5))*gC,a:i?.26+.14*n(6):.26+.32*n(6),b:i?.36+.22*n(7):.6+1.2*n(7),d:i?.032+.02*n(8):.011+.012*n(8)}});function vC(e,t){t=(t%640+640)%640;let n=Math.floor(t/gC),r=_C.length,i=0;for(let a=n-1;a<=n+1;a++){let n=_C[(a+r)%r];if(!n.on)continue;let o=t-n.s-(a<0?-640:a>=r?640:0),s=1-((e-n.x)/n.a)**2-(o/n.b)**2;s>0&&(i=Math.max(i,n.d*s*s*(3-2*s)))}return i}var yC=(e,t)=>Math.exp(-(((Math.abs(e)-.8-.22*(hC(e>0?4.7:9.4,t/8,80,8)-.5))/.27)**2));function bC(e,t){let n=Math.abs(e),r=e>0?1:2,i=(e,t,n)=>{let r=Math.min(Math.max((n-e)/(t-e),0),1);return r*r*(3-2*r)},a=-.1+.62*hC(r*7.3,t/40,16,r),o=(hC(e*.9,t/1.25,512,5)-.5)*.24+(hC(e*.23,t/5,128,6)-.5)*.9;return(n<3.2?.016*Math.exp(-((e/.36)**2))-.03*yC(e,t)-Math.min(vC(e,t),.009)+.02*(hC(e*2.1+30,t/.8,800,9)-.5):0)-.006*e*e*(n<aC)-.045*i(2.7,3.1,n)-.24*i(3.3,4.3,n)+.2*i(4.6,5.6,n)+a*Math.max(n-4.8,0)*i(4.6,7.5,n)*(n>26?26/n:1)+o*i(3.2,6,n)}var xC=(e,t,n=0)=>{let r=pC(t);return r.p.clone().addScaledVector(r.l,e).addScaledVector(r.u,bC(e,t)+n)},SC=`
float h2(vec2 p){ p = fract(p*vec2(.1031,.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y)*p.y*91.7); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
float fb(vec2 p){ return n2(p)*.5 + n2(p*2.13 + 7.)*.27 + n2(p*4.37 + 3.)*.15 + n2(p*9.1)*.08; }`,CC=e=>{e.fragmentShader=e.fragmentShader.replace(`#include <shadowmap_pars_fragment>`,J.shadowmap_pars_fragment.replaceAll(`interleavedGradientNoise( gl_FragCoord.xy ) * PI2`,`.7`))};function wC(e){let t=new mp({roughness:.9,envMapIntensity:.62});return t.onBeforeCompile=t=>{Object.assign(t.uniforms,{wind:TC,scene4:t7.scene4,projM:t7.projM},e?.uniforms),e&&CC(t),t.vertexShader=t.vertexShader.replace(`#include <common>`,`#include <common>
attribute vec2 dent; varying vec2 vG, vD; varying vec3 vUp;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vG = uv; vD = dent; vUp = normalMatrix*vec3(0.,1.,0.);`+(e?.vertex??``)),t.fragmentShader=t.fragmentShader.replace(`#include <common>`,`#include <common>
varying vec2 vG, vD; varying vec3 vUp; uniform float wind; uniform sampler2D scene4; uniform mat4 projM;${SC}
float gRoad, gWet, gLoose, gNear, gPool, gStone;${e?.pars??``}
vec2 ring(vec2 g, float cell, float rate, float sd){ vec2 q = g/cell, i = floor(q); float h = h2(i + sd), ph = wind*rate + h*7., k = floor(ph), t = ph - k; vec2 c = vec2(h2(i + sd + k*1.7), h2(i.yx + sd*2. + k*2.3))*.5 + .25, d = (q - i - c)*cell; float l = length(d), w = l - t*cell*.30; return d/max(l, 1e-4)*sin(w*620./(1. + t))*exp(-w*w*14000.)*(1. - t)*(1. - t); }
// 자갈 한 겹: (가장 가까운 돌까지의 거리 / 반지름, 돌의 번호). dens 만큼만 돌이 놓인다
vec2 peb(vec2 p, float dens){ vec2 i = floor(p), f = p - i; float b = 9., id = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), q = i + o; float a = h2(q), k = h2(q.yx + 17.3); if (h2(q + 41.7) > dens) continue;
  vec2 c = o + .5 + .36*(vec2(a, k)*2. - 1.) - f; float t = a*6.28; c = vec2(c.x*cos(t) - c.y*sin(t), c.x*sin(t) + c.y*cos(t))*vec2(1., .72 + .5*k); float d = (abs(c.x)*.35 + abs(c.y)*.35 + length(c)*.70)/(.24 + .34*k*k); if (d < b) { b = d; id = h2(q + 5.1); } } return vec2(b, id); }
float dome(float d){ return sqrt(max(0., 1. - d*d*d)); }
float surfH(vec2 g, float road){ float leafy = ${e?`true`:`road > .99`} ? 0. : fb(g*3.1)*.05 + n2(g*17.)*.020; if (road < .01) return leafy; float h = n2(g*2.3)*.004 + n2(g*95.)*.0014; return mix(leafy, h, road); }`).replace(`#include <color_fragment>`,`
vec2 g = vG; float ax = abs(g.x), edge = ${aC.toFixed(2)} + .10 - .62*n2(g*vec2(.8,.42) + 3.) - .30*fb(g*vec2(2.1,1.3)) - .10*n2(g*7.);
gRoad = smoothstep(edge + .16, edge - .10, ax + .24*(n2(g*23.) - .5) + .10*(n2(g*61.) - .5));                                   // 자갈이 풀밭으로 흩어지는 가장자리
float rutK = vD.x, foot = max(fwidth(g.x), fwidth(g.y)); gNear = 1. - smoothstep(.045, .19, foot);
gLoose = clamp(.42 + .42*smoothstep(.50, .12, ax) + .46*smoothstep(1.25, 1.95, ax) - .50*rutK + .75*(fb(g*vec2(1.3,.5) + 5.) - .5), .04, 1.);
// 물: 구덩이는 흙탕물 웅덩이, 바퀴 자국에는 길게 끊어진 물줄기
float pool = gPool = smoothstep(.0035, .0075, vD.y + .011*(fb(g*2.9 + 2.) - .5)), run = smoothstep(.66, .84, rutK*.50 + .44*n2(vec2(g.x*5.3, g.y*.62) + 11.) + .34*(n2(g*vec2(13.,4.1)) - .5))*smoothstep(.40, .62, n2(vec2(sign(g.x)*3.1 + 7.5, g.y*.19)));
${e?`pool = gPool *= smoothstep(.10,.75, sky4.x); run *= sky4.x; `:``}gWet = clamp(max(pool, max(run*.80, .14 + .26*rutK + .22*(fb(g*vec2(.9,.22) + 40.) - .5) - .20*gLoose)), 0., 1.)*gRoad${e?`*sky4.x`:``};
vec3 fines = mix(vec3(.118,.084,.050), vec3(.074,.060,.044), smoothstep(.30, .68, fb(g*vec2(1.3,.34) + 13.)))*(.62 + .55*n2(g*84.) + .26*n2(g*31.)); fines = mix(fines, vec3(.047,.034,.021)*(.7 + .5*n2(g*39.)), rutK*.80);
vec2 s1 = vec2(9., 0.), s2 = s1; if (gNear > .01 && ax < edge + 1.3) { s1 = peb(g*21., gLoose*.62); s2 = peb(g*52. + 3.7, .30 + .62*gLoose); } gStone = (dome(s1.x)*.0125 + dome(s2.x)*.0048)*gNear*gRoad; float m1 = smoothstep(1.02, .86, s1.x), m2 = smoothstep(1.05, .80, s2.x);
#define STONE(id) (mix(mix(vec3(.066,.066,.066), vec3(.215,.205,.188), (id)*(id)), vec3(.150,.105,.070), step(.80, fract((id)*7.31))))
vec3 far = mix(fines, vec3(.122,.108,.088)*(.35 + 1.3*n2(g*vec2(38.,3.)))*(.60 + .80*n2(g*vec2(9.,1.1))), .10 + .50*gLoose*(1. - .8*rutK));        // 멀리서는 돌이 뭉개진 평균색에 결만 남는다
vec3 nearC = mix(fines*(1. - .45*smoothstep(1.5, 1., s1.x)), STONE(s2.y)*(.60 + .55*dome(s2.x)), m2); nearC = mix(nearC, STONE(s1.y)*(.58 + .62*dome(s1.x)), m1);
vec3 tar = mix(far, nearC, gNear); float lit = smoothstep(.64,.80, n2(g*7.3))*smoothstep(1.3, 2.5, ax); tar = mix(tar, vec3(.115,.072,.030)*(.5 + n2(g*31.)), lit*.6);
tar *= mix(${e?`mix(1.16, .86, sky4.x)`:`.86`}, .50, gWet); tar = mix(tar, vec3(.078,.058,.036), pool*.85);
float leaf = n2(g*11.), moss = fb(g*.55 + 31.); vec3 soil = mix(vec3(.030,.022,.013), vec3(.115,.073,.034), leaf*.7 + .3*n2(g*37.)); vec3 grs = mix(vec3(.020,.030,.010), vec3(.056,.072,.021), n2(g*23.)*.6 + leaf*.4); vec3 floorC = mix(soil, grs, smoothstep(.35,.62, moss + .25*smoothstep(8.,3.,ax)));
floorC = mix(floorC, mix(mix(fines, soil, .45), nearC*.8, gNear*.6)*1.15, smoothstep(.55,.0, ax - edge + .7*(n2(g*2.3) - .5))*.75);
${e?e.color:`diffuseColor.rgb = mix(floorC*mix(.16, .42, smoothstep(9.,3.,ax)), tar*.80, gRoad);`}`).replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
${e?.glow??``}`).replace(`#include <lights_fragment_maps>`,`#include <lights_fragment_maps>
{ vec3 R = reflect(-geometryViewDir, geometryNormal), sum = vec3(0.); float w = 0., spread = mix(.13, .028, gWet);                       // 젖은 길에 비친 앞 풍경: 물막이 얇을수록 세로로 길게 번진다
  for (int i = 0; i < 9; i++) { vec3 d = normalize(R + vec3(${e?`(fract(float(i)*.618 + .3) - .5)*spread*1.5`:`0.`}, (float(i) - 3.)*spread*.33, 0.)); vec4 c = projM*vec4(d*200., 1.); vec2 q = c.xy/c.w*.5 + .5; if (c.w < 0. || q.x < .01 || q.x > .99 || q.y < .01 || q.y > .99) continue; vec4 t = texture2D(scene4, q); sum += t.rgb; w += t.a; }
  radiance = mix(radiance*mix(.42, .27, gRoad*smoothstep(.3, .9, gWet)), sum/max(w, .01), smoothstep(.3, 3., w)*gRoad${e?`*smoothstep(.02,.30, gWet)`:``})*mix(vec3(1.), vec3(.80,.755,.68), gRoad*smoothstep(.3, .8, gWet)); }      // 흙탕물이라 하늘이 누렇게 가라앉아 비친다`).replace(`#include <roughnessmap_fragment>`,`float roughnessFactor = mix(${e?`gR`:`.95`}, mix(.72, .07, smoothstep(.1, .8, gWet)), gRoad);`).replace(`#include <normal_fragment_maps>`,`
{ float e = length(vViewPosition)*.0011 + .0022, h0 = surfH(vG, gRoad), k = (1. - .97*smoothstep(.45, .85, gWet))*smoothstep(30., 4., length(vViewPosition));
  vec2 dh = vec2(surfH(vG + vec2(e,0.), gRoad) - h0, surfH(vG + vec2(0.,e), gRoad) - h0)/e*k; vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec2 gx = dFdx(vG), gy = dFdy(vG); float det = gx.x*gy.y - gx.y*gy.x; float sx = dFdx(gStone), sy = dFdy(gStone); ${e?`float sunny = smoothstep(.0, .5, sky4.w); `:`const float sunny = 0.; `}dh = dh*(1. - .5*sunny) + clamp(vec2(sx*gy.y - sy*gx.y, sy*gx.x - sx*gy.x)*sign(det)/max(abs(det), 1e-15), -1.6 + 1.2*sunny, 1.6 - 1.2*sunny)*k*mix(1., smoothstep(9., 2., length(vViewPosition)), sunny);
  vec3 T = px*gy.y - py*gx.y, B = py*gx.x - px*gy.x; T *= sign(det)/max(length(T), 1e-15); B *= sign(det)/max(length(B), 1e-15); dh += (ring(vG, .17, 2.3, 1.) + ring(vG + .07, .12, 2.9, 5.) + ring(vG + .03, .26, 1.7, 9.))*.16${e?`*sky4.y`:``}*smoothstep(.6, .9, gWet)*smoothstep(17., 3., length(vViewPosition)); normal = normalize(mix(normal, normalize(vUp), gPool*gRoad*.92) - T*dh.x - B*dh.y${e?.normal??``}); }`)},t}var TC={value:0};function EC(e,t){let n=new gp({map:e,side:2,alphaToCoverage:!0,vertexColors:!0,alphaTest:.001});return n.onBeforeCompile=e=>{Object.assign(e.uniforms,t?.uniforms,{wind:TC}),t&&CC(e),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vN2; varying float vSn; uniform float wind;${t?.vpars??``}`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vec3 io = instanceMatrix[3].xyz, ik = io; ik.xz -= 4096.*floor(io.xz/4096. + .5); vSn = fract(sin(dot(floor(position*2.1 + ik*3.), vec3(12.99,78.23,37.72)))*43758.55); float ph = ik.x*1.7 + ik.z*2.3; transformed.xz += vec2(sin(wind*1.9 + ph + position.y*.6), cos(wind*1.5 + ph*1.3 + position.x))*.010*min(position.y, 6.);
vN2 = normalize(mat3(instanceMatrix)*normal);${t?.vmain??``}`).replace(`#include <project_vertex>`,`#include <project_vertex>`+(t?.vend??``)),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
varying vec3 vN2; varying float vSn;${t?.fpars??``}`).replace(`#include <alphatest_fragment>`,`#include <alphatest_fragment>`+(t?.fmain??``)).replace(`#include <lights_lambert_pars_fragment>`,J.lights_lambert_pars_fragment.replace(`float dotNL = saturate( dot( geometryNormal, directLight.direction ) );`,`float dotNL = saturate( dot( geometryNormal, directLight.direction )*.68 + .32 );`).replace(`reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );`,`$&`+(X.rich?`float thru = pow(saturate(-dot(geometryViewDir, directLight.direction)), 3.), rim = saturate(-dot(geometryNormal, directLight.direction)); reflectedLight.directDiffuse += directLight.color*BRDF_Lambert(material.diffuseColor*vec3(1.30,1.45,.42))*(.34*rim + 1.5*thru); { vec3 hv = normalize(directLight.direction + geometryViewDir); reflectedLight.directDiffuse += directLight.color*.010*pow(abs(dot(hv, geometryNormal)), 22.); }`:``))).replace(`#include <map_fragment>`,`vec4 tx = texture2D(map, vMapUv); vec2 mp = vMapUv*vec2(textureSize(map, 0)); float lod = max(0., .5*log2(max(dot(dFdx(mp),dFdx(mp)), dot(dFdy(mp),dFdy(mp)))));
tx.a = clamp((tx.a*(1. + lod*.27) - .42)/max(fwidth(tx.a), .06) + .5, 0., 1.); diffuseColor *= tx;`).replace(`#include <normal_fragment_begin>`,`vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;`).replace(`#include <lights_fragment_begin>`,t?.lights??`#include <lights_fragment_begin>`).replace(`#include <lights_fragment_maps>`,``).replace(/vec3 outgoingLight = [^;]+;/,`vec3 n = normalize(vN2); float up = n.y*.5 + .5; vec3 outgoingLight = diffuseColor.rgb*mix(vec3(.34,.35,.24), vec3(2.9,3.0,2.95), pow(up, 1.5))*1.46; { float gl = dot(outgoingLight, vec3(.30,.59,.11)); outgoingLight = mix(vec3(gl)*vec3(.96,1.,.98), outgoingLight, .60); }
${t?`float ao = min(1., vColor.g), sn = ${ew(t)}*smoothstep(.46, .86, n.y*.36 + .17 + vSn*.58 + (tx.g - .10)*.9)*.94, sg = sn*${tw(t)}; outgoingLight *= amb()*mix(1.16, 1., sky4.x); outgoingLight = mix(outgoingLight, snowC(up)*(.45 + .55*ao), sn) + mix(reflectedLight.directDiffuse*mix(vec3(1.9,1.8,1.5), vec3(4.), sn - sg), ${nw}, sg) + diffuseColor.rgb*(1. - .85*sg)*(vGl*3. + vec3(1.,.94,.72)*sky4.w*1.25*(.35 + .65*up)*ao);`:`outgoingLight += reflectedLight.directDiffuse*2.;`}`)},n.customProgramCacheKey=()=>`leaf`+ +!!t,n}var ew=e=>e.vpars.includes(`vSnow`)?`vSnow`:`sky4.z`,tw=e=>e.vpars.includes(`vSnow`)?`clamp(vSnow - sky4.z, 0., 1.)`:`0.`,nw=`dot(reflectedLight.directDiffuse, vec3(.30,.59,.11))/max(dot(diffuseColor.rgb, vec3(.30,.59,.11)), .012)*vec3(.53,.515,.50)`,rw=`else if (kd > 5.5) {      // 큰 지도의 새 나무(flora.py 의 KIND): 정점색이 그늘이 아니라 물체색(선형)이다. 여기서는 무늬만 곱한다
  vec2 fq = fwidth(q); lich = 0.; vec3 v = vColor.rgb;
  if (kd < 6.5) { float y = q.y*11. + 1.5*n2(vec2(q.x*1.1, q.y*1.9) + vS*9.) + 1.2*n2(vec2(.5, q.y*3.7)), f = fract(y), ring = smoothstep(.20,.03, min(f, 1. - f))*smoothstep(.55,.15, fq.y*13.), cr = mix(.5, n2(q*vec2(24.,5.)), smoothstep(.034,.012, fq.x)); hue = v*(.60 + .42*b + .26*f)*(1. - (.22 + .42*h2(vec2(floor(y + .5), 3.)))*ring)*(.62 + .76*cr); }      // 야자: 잎자국 고리와 세로 실금
  else if (kd < 7.5) { float rx = fract(q.x + .5) - .5, clear = smoothstep(.012,.003, fq.y); float d = length(vec2(rx*.070, (fract(q.y/.026 + .37*floor(q.x + .5)) - .5)*.026)), wool = smoothstep(.0085,.0040, d)*clear; hue = v*(.72 + .42*b)*mix(1.14, .60, smoothstep(.10,.50, abs(rx))); hue = mix(hue, vec3(.30,.26,.185), max(wool, (1. - clear)*.10*smoothstep(.3,.0, abs(rx)))*.85); }      // 선인장: uv.x 는 골 번호, 등성이마다 솜털 자리
  else if (kd < 8.5) { float y = fract(q.y), id = h2(vec2(floor(q.y)*1.7, vS*31.)), fade = smoothstep(.6,.1, fq.y), node = smoothstep(.045,.010, min(y, 1. - y))*fade, bloom = smoothstep(.80,.97, y)*(1. - node)*fade, st = mix(.5, n2(vec2(q.x*46., q.y*.9 + id*9.)), smoothstep(.018,.006, fq.x)); hue = v*(.80 + .16*id + .30*(st - .5) + .20*b)*(1. - .62*node); hue = mix(hue, vec3(.250,.265,.205), bloom*.42); hue = mix(hue, v*vec3(.42,.36,.30), smoothstep(.70,.80, n2(q*vec2(6.,2.1) + id*20.))*.45); }      // 대나무: uv.y 는 마디 번호, 마디 밑의 흰 가루와 묵은 얼룩
  else if (kd < 9.5) { float w = q.x + .75*(n2(vec2(q.x*1.1, q.y*.21) + 3.) - .5), a = n2(vec2(w*3.3, q.y*.27)), a2 = n2(vec2(w*7.1 + 5., q.y*.55)), a0 = n2(vec2(w*1.25 + 9., q.y*.13)); vec3 gw = vec3(.42,.34,.26), ge = gw + 1.8*fwidth(vec3(a0, a, a2)), gl = smoothstep(ge, vec3(.03), abs(vec3(a0, a, a2) - .5)*2.)*gw/ge*vec3(.72,1.,.62); float gv = max(gl.x, max(gl.y, gl.z)), fib = mix(.5, n2(vec2(w*27., q.y*1.5)), smoothstep(.030,.010, fq.x)), fb2 = mix(.5, n2(vec2(w*76., q.y*4.6)), smoothstep(.011,.004, fq.x)); hue = v*(.40 + .60*fib + .42*fb2)*(1. - .86*gv)*(.80 + .42*n2(q*vec2(.8,.10) + vS*7.)); hue = mix(hue, vec3(dot(hue, vec3(.45)))*vec3(1.05,.96,.86), .12 + .34*smoothstep(.50,.85, n2(q*vec2(1.7,.32) + 21.))); }      // 거대 삼나무: 세로로 갈라진 실 같은 껍질, 볕 바랜 등성이
  else if (kd < 10.5) hue = v*(.80 + .40*b);
  else if (kd < 11.5) { float slit = smoothstep(.60,.74, n2(vec2(q.x*4.2, q.y*58.) + vS*11.))*smoothstep(.03,.006, fq.y); hue = mix(v*(.62 + .70*b), vec3(.135,.092,.068), slit*.55); hue *= .82 + .36*n2(q*vec2(1.6,7.)); }      // 벚나무: 가로 껍질눈
  else if (kd < 12.5) { hue = v*(.60 + .72*b)*(1. - .30*smoothstep(.42,.82, n2(q*vec2(7.,15.) + 1.3*n2(q*vec2(3.,5.)))))*(.80 + .40*mix(.5, n2(q*vec2(31.,8.)), smoothstep(.026,.009, fq.x))); hue = mix(hue, vec3(.150,.152,.130), smoothstep(.55,.80, n2(q*vec2(3.1,2.6) + vS*50.))*.40*smoothstep(.7,1.3, q.y)); }      // 맹그로브: 잿빛 얼룩과 잔금
  else { float g = kd < 13.5 ? 1. : 0., w = q.x + .16*g*sin(q.y*2.3 + q.x*3.), a = n2(vec2(w*mix(12., 8.5, g), q.y*mix(1.15, 2.5, g))), ge = .34 + 1.8*fwidth(a); hue = v*(.55 + .66*b)*(1. - .60*smoothstep(ge,.03, abs(a - .5)*2.)*.34/ge)*(.68 + .64*mix(.5, n2(vec2(w*41., q.y*mix(3., 9., g))), smoothstep(.020,.007, fq.x))); }      // 아카시아: 비틀린 깊은 골, 사이프러스: 세로 실 껍질
}
`;function iw(e){let t=new gp({vertexColors:!0,alphaToCoverage:!!e});return t.onBeforeCompile=t=>{Object.assign(t.uniforms,e?.uniforms),e&&CC(t),t.vertexShader=t.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vN2; varying vec2 vU2; varying float vS;${e?.vpars??``}`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vec3 io = instanceMatrix[3].xyz; vN2 = normalize(mat3(instanceMatrix)*normal); vU2 = uv; vS = fract((io.x - 4096.*floor(io.x/4096. + .5))*3.7);${e?.vmain??``}`).replace(`#include <project_vertex>`,`#include <project_vertex>`+(e?.vend??``)),t.fragmentShader=t.fragmentShader.replace(`#include <common>`,`#include <common>
varying vec3 vN2; varying vec2 vU2; varying float vS;${SC}${e?.fpars??``}`).replace(`#include <alphatest_fragment>`,`#include <alphatest_fragment>`+(e?.fmain??``)).replace(`#include <color_fragment>`,`#include <color_fragment>
${e?`vec3 hue = vec3(0.); `:``}float kd = floor(vU2.x*.01 + .001); vec2 q = vec2(vU2.x - kd*100., vU2.y); vec3 n = normalize(vN2); float b = n2(q*vec2(10.,3.4) + vS*40.)*.40 + n2(q*vec2(27.,15.))*.38 + n2(q*vec2(61.,38.))*.22, lich = smoothstep(.60,.72,n2(q*vec2(2.2,1.6) + vS*90.)); vec3 bk = mix(vec3(.035,.028,.022), vec3(.17,.145,.12), b*b*1.5);
if (kd > .5 && kd < 1.5) { float fine = smoothstep(.060,.012, max(fwidth(q.x), fwidth(q.y))), hi = smoothstep(2.6, 6.8, q.y + b*1.6); vec2 p = q*vec2(10.,3.6) + vS*17. + .5*b; float gap = smoothstep(.0,.12, abs(n2(p) - .5))*mix(.6, 1., smoothstep(.0,.09, abs(n2(p*2.3 + 5.) - .5))), flake = n2(q*vec2(47.,23.)); gap = mix(.72, gap, fine*(1. - .55*hi)); bk = mix(vec3(.024,.019,.016), mix(vec3(.128,.108,.090), vec3(.172,.100,.062), hi)*(.50 + .55*b + .50*mix(.5, flake, fine)), gap); lich *= .4; }      // 아래는 잿빛 판, 위로 갈수록 붉다
else if (kd > 1.5 && kd < 2.5) { float slit = smoothstep(.66,.76, n2(q*vec2(2.6,31.) + vS*13.))*.8, foot = smoothstep(1.7,.1, q.y)*smoothstep(.36,.56, n2(q*vec2(7.,3.1))); bk = mix(mix(vec3(.180,.166,.142), vec3(.315,.295,.258), b), vec3(.035,.031,.028), max(slit, foot)); lich *= .25; }
else if (kd > 2.5 && kd < 3.5) { float gr = n2(q*vec2(27.,1.3)); bk = mix(vec3(.075,.070,.063), vec3(.235,.222,.20), b*.5 + gr*.5); }
${e?rw:``}else if (kd > 4.5) bk = vec3(.062,.043,.034)*(.6 + .7*b);
bk = mix(bk, vec3(.17,.19,.13), lich*.6); float mos = smoothstep(1.5, .0, q.y + 1.3*(b - .5))*step(kd, 4.5)*smoothstep(.30,.62, n2(q*vec2(3.1,2.3) + vS*31.) + .25*n.x); bk = mix(bk, vec3(.050,.068,.020)*(.6 + .8*b), mos*.75); diffuseColor.rgb = ${e?`kd > 5.5 ? hue : `:``}vec3(min(dot(vColor.rgb, vec3(.34)), 1.15))*bk;      // 잎의 물든 빛깔은 껍질에 옮기지 않는다`).replace(`#include <lights_fragment_begin>`,e?.lights??`#include <lights_fragment_begin>`).replace(`#include <lights_fragment_maps>`,``).replace(/vec3 outgoingLight = [^;]+;/,`float up = n.y*.5 + .5; vec3 outgoingLight = diffuseColor.rgb*mix(vec3(.35), vec3(2.1,2.2,2.3), pow(up, 1.1));
${e?`float sn = `+ew(e)+`*clamp(smoothstep(.30,.75, n.y) + .75*smoothstep(.45,.95, dot(n.xz, vec2(.8,-.6)) + .5*(b - .5)), 0., 1.), sg = sn*`+tw(e)+`; outgoingLight *= amb()*mix(1.35, .92, sky4.x); outgoingLight = mix(outgoingLight, snowC(max(up, .7)), sn) + mix(reflectedLight.directDiffuse*mix(1.25, 4., sn - sg), dot(reflectedLight.directDiffuse, vec3(.30,.59,.11))/max(dot(diffuseColor.rgb, vec3(.30,.59,.11)), .012)*vec3(.53,.515,.50), sg) + diffuseColor.rgb*(1. - .85*sg)*(vGl*2. + vec3(1.,.90,.74)*sky4.w*.75);`:`outgoingLight += reflectedLight.directDiffuse;`}`)},t.customProgramCacheKey=()=>`bark`+ +!!e,t}function aw(){let e=new fp({side:1,depthWrite:!1,fog:!1,uniforms:{fogC:{value:cC}},vertexShader:`varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position = p.xyww; }`,fragmentShader:`varying vec3 d; uniform vec3 fogC;${SC}
      void main(){ vec3 n = normalize(d); float el = n.y; vec2 q = n.xz/(abs(el) + .22); float c = fb(q*1.3 + 5.)*.65 + fb(q*3.1)*.35;
        vec3 s = mix(vec3(.66,.72,.78), vec3(1.12,1.17,1.24), smoothstep(.30,.68,c)); s = mix(vec3(.74,.79,.83), s, smoothstep(.02,.35,el))*.66;
        float az = atan(n.x, n.z), rid = .045 + .035*fb(vec2(az*3.1, 1.)) + .012*n2(vec2(az*60., 2.)); s = mix(s, fogC*1.30, smoothstep(.006,-.006, el - rid));
        gl_FragColor = vec4(s,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}),t=new sc(new ep(400,48,32),e);return t.frustumCulled=!1,t.renderOrder=-10,t}function ow(){let e=new Cf(1,0),t=e.attributes.position;for(let e=0;e<t.count;e++){let n=t.getX(e),r=t.getY(e),i=t.getZ(e),a=.72+.5*mC(Math.round(n*50),Math.round(r*50),Math.round(i*50)+3);t.setXYZ(e,n*a,r*a,i*a)}return e.computeVertexNormals(),e}var sw=class e{models;root=new bi;sky=aw();fog=new ta(cC.getHex(bt),.014);world=new bi;chunks=[];period=new U(dC[640],0,fC[640]);back=new K;tris=0;rain=new e9;constructor(e){this.models=e,this.fog.color.copy(cC),this.root.add(this.world,this.sky,this.rain.streaks),this.world.add(this.rain.splashes);let t=wC(),n=new yi,r=new q,i=ow(),a=new mp({roughness:.55,envMapIntensity:.55,flatShading:!0});for(let o=0;o<iC;o++){let s=o*rC,c={},l=(e=>()=>mC(o,e++,77))(0),u=(e,t,i,a,o=0,s=.05,u=.22)=>{n.position.copy(xC(t,i,-o)),n.rotation.set((l()-.5)*s*2,l()*oC,(l()-.5)*s*2),n.scale.setScalar(a),n.updateMatrix();let d=1+(l()-.5)*u*2,f=/broad|shrub|grass|fern/.test(e),p=f&&l()<(/shrub/.test(e)?.3:.16)?.25+.3*l():0,m=f&&!p?.55+.45*l():0;r.setRGB(d*(1+(l()-.5)*u+p-.4*m),d*(1+p*.4+.1*m),d*(1+(l()-.5)*u*.8-.12*m)),(c[e]??=[]).push([n.matrix.clone(),r.clone()])};for(let e of[1,-1]){let t=0;for(let[n,r]of[[6.8,4.6],[9.8,4.2],[13.2,4],[17,4.2],[21.5,4.6],[27,5],[33.5,5.6],[41,6.4],[50,7]]){for(let i=s+l()*r;i<s+rC;i+=r*(.7+.6*l())){let r=hC(e*3.1,i/32,iC,11+e),a=e*(n+(l()-.5)*2.6);if(t<2&&l()<.55*r+.18)continue;let o=l()<(t<2?.22:.62)+.3*(hC(e*9,i/64,iC/2,4)-.5),s=Math.floor(l()*3),c=(o?.72:.78)+.5*l();u((o?`spruce`:`broad`)+s+(t<3?``:`_far`),a,i,c*(t===0?.62:1),.05,.05)}t++}for(let t=0;t<34;t++){let t=5.6+7*l()**1.3,n=s+l()*rC;u(l()<.62?`shrub0`:`shrub1`,e*t,n,.55+.75*l(),.08,.12)}for(let t=0;t<95;t++){let t=s+l()*rC;u(hC(e*5,t/16,40,21)>.5?`bracken`:`fern`,e*(3.7+5.5*l()**1.4),t,.7+.7*l(),.02,.2)}for(let t=0;t<900;t++){let t=2.37+6.5*l()**1.75,n=s+l()*rC,r=hC(t*.7+e*40,n/4,160,31);u(l()<.25+.75*r?`grass1`:`grass0`,e*t,n,(.45+.75*l())*(t<2.9?.34:t<3.4?.62:1),.02,.15)}for(let t=0;t<3;t++)l()<.7&&u(l()<.7?`rock0`:`rock1`,e*(4.4+4*l()),s+l()*rC,.5+.9*l(),.1,.4,.12)}for(let e of[1,-1])if(e>0?o%7<4:o%9>6)for(let t=s;t<s+rC-.1;t+=3.2){let n=xC(e*5,t),r=xC(e*5,t+3.2).sub(n),i=pC(t).l.clone(),a=r.length()/3.2;r.normalize();let o=r.clone().cross(i).normalize();i.crossVectors(o,r),(c.fence??=[]).push([new K().makeBasis(i,o,r.multiplyScalar(a)).setPosition(n),new q(1,1,1)])}o%3==1&&u(`marker`,o%2?-3.45:3.45,s+9,1,0,.03,.04);for(let e=0;e<2;e++)u(`post`,e?-3.35:3.35,s+24,1,0,.05,.05);let d=(t,n=t)=>c[t]?e.get(n).map(({geo:e,mat:n})=>{let r=new ol(e,n,c[t].length);return c[t].forEach(([e,t],n)=>{r.setMatrixAt(n,e),r.setColorAt(n,t)}),r.computeBoundingSphere(),this.world.add(r),r}):[],f=Object.keys(c),p=f.filter(e=>/^(spruce|broad)\d$/.test(e)),m=f.filter(e=>/^(grass|fern|bracken)/.test(e)),h=new ol(i,a,1500);for(let e=0;e<1500;e++){let t=l(),i=l()<.5?1:-1,a=t<.36?(l()+l()+l()-1.5)*.52:t<.9?i*(1.25+1.75*Math.sqrt(l())):(l()-.5)*5,o=.007+.034*l()**3.4,c=l(),u=.55+.9*l()**2;n.position.copy(xC(a,s+l()*rC,o*.3)),n.rotation.set(l()*oC,l()*oC,l()*oC),n.scale.set(o*(.8+.5*l()),o*.75,o*(.8+.5*l())),n.updateMatrix(),h.setMatrixAt(e,n.matrix),h.setColorAt(e,c<.22?r.setRGB(.11*u,.078*u,.052*u):r.setRGB(.098*u,.095*u,.089*u))}h.computeBoundingSphere(),this.world.add(h),this.chunks.push({grit:h,s,ground:this.groundChunk(s,t),near:p.flatMap(e=>d(e)),far:p.flatMap(e=>d(e,e+`_far`)),close:m.flatMap(e=>d(e)),both:f.filter(e=>!p.includes(e)&&!m.includes(e)).flatMap(e=>d(e))})}}groundChunk(e,t){let n=[];for(let e=-62;e<=62.01;){n.push(e);let t=Math.abs(e+(e<0?.01:-.01));e+=t<3.2?.2:t<7?.45:t<16?1.3:4}let r=[],i=[],a=[],o=[],s=[],c=n.length;for(let t=0;t<=100;t++){let s=e+rC*t/100;for(let e of n){let t=xC(e,s),n=xC(e+.1,s).sub(xC(e-.1,s)),c=xC(e,s+.16).sub(xC(e,s-.16)).cross(n).normalize();r.push(t.x,t.y,t.z),i.push(c.x,c.y,c.z),a.push(e,s),o.push(yC(e,s),vC(e,s))}}for(let e=0;e<100;e++)for(let t=0;t<c-1;t++){let n=e*c+t;s.push(n,n+c,n+1,n+1,n+c,n+c+1)}let l=new es;l.setAttribute(`position`,new po(r,3)),l.setAttribute(`normal`,new po(i,3)),l.setAttribute(`uv`,new po(a,2)),l.setAttribute(`dent`,new po(o,2)),l.setIndex(s),l.computeBoundingSphere();let u=new sc(l,t);return this.world.add(u),u}static async load(t){let[n,r]=await Promise.all([new r9().loadAsync(`${t}models/forest.glb`),new eh().loadAsync(`${t}textures/leaves.webp`)]);r.colorSpace=yt,r.flipY=!1,r.anisotropy=8;let i=EC(r),a=iw(),o=(e,t)=>new mp({color:new q(e[0],e[1],e[2]),roughness:t,vertexColors:!0}),s={leaf:i,bark:a,stone:o([.055,.056,.052],.8),paint_white:o([.62,.61,.56],.6),post:o([.115,.108,.098],.85),wire:o([.2,.2,.2],.5)},c=new Map;for(let e of n.scene.getObjectByName(`forest`).children)e.traverse(t=>{if(!(t instanceof sc))return;let n=e.userData.name,r=c.get(n)??[];r.push({geo:t.geometry,mat:s[t.material.name.replace(/\.\d+$/,``)]}),c.set(n,r)});return new e(c)}stone(e){let{geo:t,mat:n}=this.models.get(`rock0`)[0],r=new sc(t,n);return r.scale.setScalar(e/.55),r}place(e,t,n){let r=pC(n);e.position.copy(xC(t,n)),e.quaternion.setFromRotationMatrix(new K().makeBasis(r.l,r.u,r.f)),this.world.add(e)}update(e,t,n=24){TC.value=t,this.rain.update(t+.001,e,n,(e,t)=>xC(e,t,.004));let r=pC(e),i=new K().makeBasis(r.l,r.u,r.f).setPosition(r.p);this.world.matrixAutoUpdate=!1,this.world.matrix.copy(i.clone().invert());{let t=pC(e-n/50);this.back.makeBasis(t.l,t.u,t.f).setPosition(t.p).invert().multiply(i)}this.tris=0,this.sky.quaternion.setFromRotationMatrix(new K().extractRotation(this.world.matrix));for(let t of this.chunks){let n=Math.ceil((e-24-rC-t.s)/640),r=t.s+n*640+rC/2-e,i=r<sC,a=(e,t)=>{for(let r of e)if(r.visible=t,t){r.position.copy(this.period).multiplyScalar(n);let e=r.geometry;this.tris+=(e.index?e.index.count:e.attributes.position.count)/3*(r.count??1)}},o=i&&r<82;a([t.ground],i),a([t.grit],i&&r<58),a(t.near,o),a(t.far,i&&!o),a(t.both,i&&r<190),a(t.close,i&&r<105)}this.world.matrixWorldNeedsUpdate=!0}},cw=r({CARW:()=>a5,EYE:()=>fw,EYEC:()=>o5,YIELD:()=>pw,earthMaterial:()=>gw,field:()=>hw,loadGround:()=>uw}),lw=null,uw=e=>lw??=dw(e);async function dw(e){let t=await new r9().loadAsync(`${e}models/ground.glb`),n=new Map,r=null;if(t.scene.traverse(e=>{if(!(e instanceof sc))return;let t=e.userData.name??e.name;t===`tiles`?r=e.material:n.set(t,e.geometry)}),!r)throw Error(`ground.glb 에 땅 그림이 없다`);let{map:i,normalMap:a}=r,o=new eh,s=X.lean?[]:await Promise.all([`crust`,`ash`].flatMap(t=>[`color`,`normal`].map(n=>o.loadAsync(`${e}textures/ground/${t}_${n}.webp`)))),l=[],u=(e,t)=>{let n=e.image,r=n.width/2,i=new OffscreenCanvas(r,r).getContext(`2d`,{willReadFrequently:!0}),a=4+s.length/2,o=new Uint8Array(r*r*4*a);for(let e=0;e<a;e++){e<4?i.drawImage(n,-(e%2)*r,-(e>>1)*r):i.drawImage(s[(e-4)*2+ +!t].image,0,0,r,r);let a=i.getImageData(0,0,r,r).data;if(o.set(a,e*r*r*4),t){let e=[0,0,0];for(let t=0;t<a.length;t+=28)for(let n=0;n<3;n++)e[n]+=(a[t+n]/255)**2.2;l.push(e.map(e=>e/(a.length/28)))}}let u=new gr(o,r,r,a);return u.wrapS=u.wrapT=c,u.magFilter=m,u.minFilter=g,u.generateMipmaps=!0,u.anisotropy=X.aniso,t&&(u.colorSpace=yt),u.needsUpdate=!0,e.dispose(),u};return{color:u(i,!0),normal:u(a,!1),mean:l,models:n}}var fw={value:new U},pw={value:1},mw=()=>J.lights_fragment_begin.replaceAll(`receiveShadow )`,`receiveShadow && sky4.w > .001 )`);function hw(e=0,t=0,n=1e6,r=1,i=0){return{fade:t>0||n<1e5,uniforms:{sky4:yw,airK:{value:i5.wx},eyeC:o5,yieldK:pw,lamps:bw,band:{value:new G(e,t,n,r)},ends:{value:i}},lights:mw(),vpars:`
uniform vec3 eyeC; uniform vec4 band, sky4; uniform float ends, yieldK; varying vec2 vB; varying vec3 vGl; varying float vSnow;${aT}
// 차 좌표의 점 p 가 바깥 카메라와 차 사이를 가리는가: 0 가림 .. 1 비켜 있음
float aside(vec3 p){ vec3 d = vec3(0., .75, 0.) - cameraPosition, q = p - cameraPosition; float l = dot(d, d); if (l < 5. || yieldK < .5) return 1.; float t = clamp(dot(q, d)/l, 0., 1.), r = mix(.55, 1.45, t); return max(.004, smoothstep(r*.8, r*1.45, length(q - d*t))*smoothstep(.7, 1.9, length(q))); }`,vmain:`
{ vec3 eye = (eyeC - modelMatrix[3].xyz)*mat3(modelMatrix), il = io; il.xz -= 4096.*floor(io.xz/4096. + .5); vSnow = sky4.z;      // il: 그 식물이 심긴 판의 좌표. 떠 있는 묶음의 기준 판이 바뀌어도 난수가 그대로다
#ifdef USE_INSTANCING_COLOR
{ float sc = floor(instanceColor.r*.25 + .0005); vSnow = max(sky4.z, sc/63.); vColor.r -= color.r*4.*sc; }      // 붉은 칸에 4*floor(63*눈) 을 얹어 보낸다. 섬은 0
#endif
float ds = distance(io.xz, eye.xz), q = fract(il.x*7.31 + il.z*3.77), s = ends > 0. ? 1. - smoothstep(ends*(.50 + .36*q), ends*(.64 + .36*q), ds) : 1.; vB = vec2(band.y > 0. ? smoothstep(band.x - band.y, band.x, ds) : 1., (1. - smoothstep(band.z, band.z + band.w, ds))*step(.02, s)); transformed *= s;
if (ds < 30. && yieldK > .5) { vec3 c = (modelMatrix*vec4(io, 1.)).xyz; if (abs(c.y) < 1.4) transformed.y *= mix(.14, 1., smoothstep(-.15, .60, max(abs(c.x) - 1.05, abs(c.z) - 2.35))); }      // 차 밑에 깔린 풀과 덤불은 눕는다
vec3 cp = (modelMatrix*instanceMatrix*vec4(transformed, 1.)).xyz; if (ds < 60.) vB.y *= aside(cp); vGl = ds < 90. ? carlight(cp) : vec3(0.); }`,vend:`
if (vB.x*vB.y <= 0.) gl_Position = vec4(0., 0., -2., 1.);`,fpars:`
uniform vec4 sky4; uniform float airK[4]; varying vec2 vB; varying vec3 vGl; varying float vSnow;
vec3 amb(){ return airK[1]*mix(vec3(.60,.70,.84), vec3(1.), airK[0]); }
vec3 snowC(float up){ return vec3(.36,.385,.41)*(.45 + .55*up)*amb(); }`,fmain:`
diffuseColor.a *= vB.x*vB.y; if (diffuseColor.a < `+bx+`) discard;`}}function gw(e,t=!1){let n=new mp({vertexColors:!0,roughness:.9,side:2,envMapIntensity:.62,alphaToCoverage:e.fade});return n.onBeforeCompile=n=>{Object.assign(n.uniforms,e.uniforms,{wind:TC,tStone:s5}),CC(n),n.vertexShader=n.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vN2, vP2; uniform sampler2D tStone; varying vec4 vSt;${t?` varying vec2 vLi;`:``} uniform float wind;${e.vpars}`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vec3 io = instanceMatrix[3].xyz, ik = io - vec3(4096.,0.,4096.)*floor(io/4096. + .5); vP2 = position + fract(ik*.37)*9.; transformed.xz += vec2(sin(wind*2.3 + ik.x*1.7 + ik.z*2.3 + position.x*4.), cos(wind*1.9 + ik.x + position.z*4.))*.09*position.y*position.y*${t?`0.`:`step(position.y, .8)`};${t?` vLi = uv;`:``} vN2 = normalize(mat3(instanceMatrix)*normal);
{ vec4 st = textureLod(tStone, (ik.xz + 2048.)/4096. + ${(.5/512).toFixed(9)}, 0.); st.rgb *= 3.; float sl = dot(st.rgb, vec3(.3,.5,.2)); st.rgb = mix(mix(vec3(sl), st.rgb, .4)*.42, st.rgb, smoothstep(.55, .88, sl)); vSt = vec4(st.rgb/max(1., sl*.82), smoothstep(.70, .79, st.a)); }      // 그 자리의 바위색과, 이끼가 살 만큼 젖는가. 화산의 바위는 검은 현무암이다. 섬에서는 1,1,1,1
${e.vmain}`).replace(`#include <project_vertex>`,`#include <project_vertex>`+e.vend),n.fragmentShader=n.fragmentShader.replace(`#include <common>`,`#include <common>
varying vec3 vN2, vP2; varying vec4 vSt;${t?` varying vec2 vLi;`:``} float gCov;${e.fpars}
float h3(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y)*p.z); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`).replace(`#include <alphatest_fragment>`,`#include <alphatest_fragment>`+(e.fade?e.fmain:``)).replace(`#include <color_fragment>`,`#include <color_fragment>
float close = ${X.lean?`0.`:`smoothstep(16., 9., length(vViewPosition))`}, grain = .5, patchy = .5; if (close > .01) { grain = mix(.5, .5*n3(vP2*vec3(26., 60., 60.)) + .5*n3(vP2*170.), close); if (vSnow > .003) patchy = mix(.5, n3(vP2*22.), close); }
${t?`float speck = .5, blot = .5; vec3 bump = vec3(0.); if (close > .01) { speck = mix(.5, n3(vP2*74.), close); blot = mix(.5, n3(vP2*21.), close); bump = (vec3(n3(vP2*34.), n3(vP2*34. + 9.), n3(vP2*34. + 17.)) - .5)*.55*close + (vec3(n3(vP2*95.), n3(vP2*95. + 5.), n3(vP2*95. + 13.)) - .5)*.40*close; }
float li = smoothstep(-.02, .05, vLi.x - .52 + (blot - .5)*.50 + (speck - .5)*.34)*(.55 + .45*speck), mo = smoothstep(-.05, .09, vLi.y - .50 + (blot - .5)*.42 + (speck - .5)*.40); li *= mix(.12, 1., vSt.a); mo *= vSt.a; bump *= 1. - .4*li; diffuseColor.rgb *= vSt.rgb;
diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.225,.232,.190), vec3(.255,.142,.036), smoothstep(.80, .86, vLi.x + (blot - .5)*.2)), li*.80); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.034,.047,.014)*(.45 + 1.1*speck), mo*.94);`:`{ float hi = max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b), lo = min(min(diffuseColor.r, diffuseColor.g), diffuseColor.b); diffuseColor.rgb *= mix(vSt.rgb, vec3(1.), smoothstep(.22, .42, (hi - lo)/max(hi, .001))); }      // 잿빛인 돌과 자갈만 그 고장의 바위색을 입는다. 흙덩이와 낙엽은 그대로
`}diffuseColor.rgb *= (.66 + .68*grain)*mix(1.55, .92, sky4.x); gCov = vSnow*smoothstep(.34, .80, normalize(vN2).y + .60*(patchy - .5)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.47,.492,.515), gCov*.92);`).replace(`#include <roughnessmap_fragment>`,`float roughnessFactor = mix(mix(.95, .58, sky4.x), .9, gCov);`).replace(`#include <normal_fragment_begin>`,`vec3 normal = normalize(vNormal${t?` + bump`:``}), nonPerturbedNormal = normal;`).replace(`#include <lights_fragment_begin>`,e.lights).replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb*(vGl + vec3(1.,.90,.74)*sky4.w*(.62 - .30*normalize(vN2).y));`)},n.customProgramCacheKey=()=>`earth`+ +!!e.fade+(t?`r`:``),n}async function _w(e,t){let n=new eh,[r,i]=await Promise.all([Promise.all([`noise`,`asphalt`,`crack`].map(t=>n.loadAsync(`${e}world/${t}.png`))),uw(e)]);for(let e of r)e.wrapS=e.wrapT=c,e.anisotropy=X.aniso,e.generateMipmaps=!0,e.minFilter=g;let a=t.tex;return s5.value=a.stone,a.relief.anisotropy=X.aniso,a.relief.needsUpdate=!0,{noise:r[0],asphalt:r[1],crack:r[2],mask:a.mask,relief:a.relief,tone:a.tone,stone:a.stone,kit:a.kit,land:i.color,landN:i.normal,mean:i.mean.map(([e,t,n])=>new U(e,t,n))}}var vw=e=>({tNoise:{value:e.noise},tMask:{value:e.mask},tRelief:{value:e.relief},tTone:{value:e.tone},tStone:{value:e.stone},tKit:{value:e.kit},carW:a5,sun:i5.sun,fogC:i5.fogC,time:i5.time,scene4:t7.scene4,projM:t7.projM,lamps:bw,sky4:yw,tLand:{value:e.land},tLandN:{value:e.landN},landM:{value:e.mean}}),yw={value:new G(1,1,0,0)},bw={value:new G(1,0,0,0)},xw=e=>e-Math.floor(e),Sw=e=>e.toFixed(9).replace(/0+$/,``).replace(/^(-?)0\.(?=\d)/,`$1.`),Cw=e=>`fract(gK*${Sw(xw(4096/e))})`,ww=(e,t,n=0)=>`nz(${e}, ${Sw(t)}, ${n?Sw(n)+` + `:``}${Cw(t)})`,Tw=(e,t,n=`gK`)=>{let r=[...e,...t].map(e=>e*4096),i=e=>`mat2(${r.map(t=>Sw(e(t))).join(`,`)})`;return`cell(${i(Math.floor)}, ${i(xw)}, ${n})`},Ew=`uniform mat4 modelMatrix; uniform vec3 carW; vec2 gK; void sector(){ vec3 T = modelMatrix[3].xyz; gK = floor((T*mat3(modelMatrix) + carW).xz/4096. + .5); }`,eT=`
// 라벤더의 바닥 배율은 한도(3)에 걸려 분홍으로 뜬다. 보라로 돌린다
const vec3 VIOLET = vec3(.63, .97, .93);
/** 소금벌판과 사막처럼 밝은 땅이 볕에 하얗게 날아가지 않게 누른다. 어두운 땅은 그대로다 */
vec3 calm(vec3 c){ return c*mix(1., .62, smoothstep(.08, .30, dot(c, vec3(.3,.5,.2)))); }
/** 눈이 반쯤 덮인 고장: 바람이 쓸어 간 얼룩. s 쌓인 눈의 몫, q 큰 잡음 */
float hq(vec2 p){ vec3 q = fract(p.xyx*vec3(.1031,.1030,.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
float vast(vec2 p){ vec2 i = floor(p), f = p - i; f = f*f*(3. - 2.*f); return mix(mix(hq(i), hq(i + vec2(1.,0.)), f.x), mix(hq(i + vec2(0.,1.)), hq(i + vec2(1.,1.)), f.x), f.y); }
/** 바람이 눈을 쌓고 쓸어 가는 큰 자리: 되풀이되지 않는 세계 좌표의 잡음이라 멀리서 보아도 무늬가 겹치지 않는다. 바람을 받는 비탈은 드러난다. q 는 가장자리를 흩는 잔 얼룩 */
float drift(vec2 w, vec3 n, float q){ const mat2 R = mat2(.8, .6, -.6, .8); vec2 W = R*(w + 4096.*gK); return vast(W/vec2(230., 130.))*.43 + vast(W/vec2(61., 33.) + 7.)*.29 + vast(W/vec2(15., 9.) + 3.)*.18 + q*.10 - dot(n.xz, vec2(.55, -.35))*.9; }
/** 얼음이 드러나는 자리. 가까이서는 잔 얼룩, 멀어지면 되풀이되지 않는 큰 얼룩 */
float icy(vec2 w, float q, float px){ vec2 W = w + 4096.*gK; return mix(q, vast(W/vec2(13., 8.) + 11.)*.55 + vast(W/vec2(47., 29.) + 5.)*.45, smoothstep(.02, .10, px)); }
/** 벼랑 낯(옆, 높이)의 되풀이되지 않는 얼룩 둘 */
vec2 scar(vec2 F, float px){ return vec2(vast(F/vec2(53., 31.) + 5.)*.45 + mix(vast(F/vec2(17., 9.) + 9.), .5, smoothstep(1.2, 4., px))*.55, vast(F/vec2(29., 19.) + 21.)); }
float swept(float s, float q){ return s*(1. - (1. - s)*1.75*smoothstep(.45, .55, q)); }
/** 그늘진 벼랑에 볕 받은 바닥이 되비치는 빛. 섬 밖에만 든다. c 겉의 색, up 법선의 위쪽 몫 */
vec3 rebound(vec3 c, float up){ return c*vec3(1.,.84,.66)*(sky4.w*(.50 + .55*smoothstep(1.7, 2.8, c.r/max(c.b, .002)))*smoothstep(.88, .25, up)*min(1., dot(gK, gK))); }
/** 바위 층. 붉은 사암의 층은 거의 판판하다: 잔 잡음으로 흔들면 톱니와 알갱이가 되니 매끄러운 lo 로만 느리게 휜다 */
vec3 strata(vec3 k, float y, vec3 a, vec3 b, float c, float hue, float dy, float on, float lo, out float up){ float red = smoothstep(1.2, 1.9, hue), yy = y + (a.r - .5)*mix(15., .9, red) + (b.r - .5)*mix(2.4, .3, red) + (c - .5)*mix(.5, .2, red) + (lo - .5)*mix(3., 5., red), f = smoothstep(3.2, .7, dy), g = smoothstep(.36, .60, lo); vec3 p = textureGrad(tNoise, vec2(yy/53., .313), vec2(dy/53., 0.), vec2(0.)).rgb, q = textureGrad(tNoise, vec2((yy + (p.b - .5)*22.)/14.3, .771), vec2(dy/14.3, 0.), vec2(0.)).rgb;
  float l = dot(k, vec3(.40,.40,.20)); vec3 r = k*clamp(1. + ((p.r - .5)*1.3 + (q.g - .5)*1.1*f*(.35 + .85*g))*mix(.75, 1.7, red), .42, 1.8); r = mix(r, l*vec3(1.95,1.55,1.16), red*smoothstep(.60, .70, p.b*.7 + q.b*.3)*.75); r = mix(r, r*vec3(.80,.56,.50), red*smoothstep(.44, .30, p.g*.5 + q.r*.5)*.8); up = (q.b - .5)*mix(1.1, 1.3, red)*f*g*smoothstep(.42, .64, p.g); return mix(k, r, on); }`,tT=`  if (gOff > 0. && gKit.r + gKit.g + gKit.b + gKit.a > .004) { vec4 kt = gKit*(1. - rock)*gOff; kt.b = basalt*(1. - rock*smoothstep(.90, .70, n.y));      // 용암의 판판한 바위는 굳은 용암이다
     vec2 e, wp = w + (textureLod(tNoise, w/7.3 + .4 + ${Cw(7.3)}, 3.).gb - .5)*1.7;
    if (kt.r > .01) { float q = kt.r*max(sand, .35), f1 = smoothstep(.075, .02, px), f2 = smoothstep(.75, .18, px), v = dot(textureLod(tNoise, w/29. + ${Cw(29)}, 4.).rg - .5, vec2(24., 9.)); const vec2 k1 = vec2(${[23500,10156].map(e=>Sw(e*Math.PI/2048)).join(`,`)}), k2 = vec2(${[2750,1190].map(e=>Sw(e*Math.PI/2048)).join(`,`)}); float p1 = dot(w, k1) + v*1.7, p2 = dot(w, k2) + v*.55, m = smoothstep(.25, .6, b.r*.6 + a.b*.4);      // 바람결: 손가락 폭의 잔결과 한 걸음 폭의 큰 결. 파수가 2π/4096 의 정수배라 판을 넘어 이어진다
      gT += (normalize(k1)*(cos(p1) + .35*cos(2.*p1 + .9))*.36*f1*m + normalize(k2)*(cos(p2) + .3*cos(2.*p2 + 1.1))*.24*f2)*q; col *= 1. + q*(sin(p1)*.13*f1*m + sin(p2)*.09*f2); }
    if (kt.g > .01) { float q = some(kt.g, b.r*.6 + (1. - a.r)*.4), salt = smoothstep(2.2, 2.7, min(tn.r, tn.b)), rim = 0., id = .5, f = ${X.lean?`0.`:`smoothstep(.55, .12, px)*step(.01, salt)`}; vec2 g = vec2(0.); vec4 mud = vec4(1., 1., 1., .45);${X.lean?``:` if (salt < .99) { mud = tile(w, 4, pick, ns); mud = mix(mud, vec4(1., 1., 1., .45), salt); g = ns*(1. - salt); }`} if (q > .01) {
      if (f > .01) { vec4 s = slab(mix(wp, w + (wp - w)*.22, salt)*.4375, vec4(gK*1792., 0., 0.), e); id = s.w; float r = s.z/.4375 + (d.g - .5)*.14 + (c.b - .5)*.12; rim = smoothstep(mix(.07, .20, salt), .0, r); g += (e*rim*-.75)*salt; float f3 = smoothstep(.12, .03, px); if (f3 > .01) { s = slab(wp*1.75 + 5., vec4(gK*7168., 0., 0.), e); r = s.z/1.75 + (d.r - .5)*.10; float r3 = smoothstep(.045, .0, r)*f3; rim = max(rim, r3*.30); g += e*r3*-.35*salt; } rim *= f*salt; }
      vec3 cc = vec3(.18,.178,.17)*mix(1.12, .94, salt)*(.84 + .32*c.g)*(1. - .24*salt*smoothstep(.40, .72, a.r*.6 + b.r*.4))*(1. + (id - .5)*.10*salt); cc *= mix(mud.rgb, vec3((1. + .34*rim)*mix(1., .82, smoothstep(.50, .68, b.r*.6 + d.g*.4))), salt); vec3 u = mix(vec3(1.), vec3(1.10,1.,.84), (1. - salt)*c.r); col = mix(col, cc*u*tn, q); gT = mix(gT, g + (d.rg - .5)*mix(.30, .16, salt), q); h = mix(h, mix(mud.a, .45 + .3*rim, salt), q); gR = mix(gR, .84, q);
      float pool = q*salt*sky4.x*smoothstep(.38, .60, a.r*.5 + b.r*.4 + c.g*.1 - rim*.12); gR = mix(gR, .05, pool); col *= 1. - .42*pool; gT *= 1. - .94*pool; } }      // 비가 고인 소금벌판은 하늘을 비춘다
    if (kt.b > .01) { float q = some(kt.b, a.r*.5 + b.r*.5); if (q > .01) { t = tile(w, ${X.lean?2:5}, pick, ns); float lava = smoothstep(.44, .56, (1. - a.r)*.35 + b.r*.5 + c.r*.15), rust = smoothstep(.62, .80, b.g*.4 + c.r*.6); vec3 ac = vec3(.056,.054,.052)*(.70 + .60*c.g)*mix(vec3(1.), t.rgb, .80); ac = mix(ac*1.18, ac*.78, lava); ac = mix(ac, vec3(.100,.050,.034)*t.rgb*(.7 + .6*d.g), rust*.50); float ah = t.a, r = .92;      // 재와 분석(붉게 삭은 알갱이), 굳은 용암
      ${X.lean?``:`if (lava > .01 && px < .3) { float f = smoothstep(.30, .08, px)*lava; vec2 wl = w + (wp - w)*.2; vec4 s = slab(wl*.625, vec4(gK*2560., 0., 0.), e), s2 = slab(wl*2.5 + 3., vec4(gK*10240., 0., 0.), ns); float r1 = s.z/.625 + (d.r - .5)*.12, r2 = s2.z/2.5 + (d.g - .5)*.06, gp = smoothstep(.0, .10, r1)*(.55 + .45*smoothstep(.0, .035, r2)); ac = mix(ac, vec3(.050,.049,.050)*(.72 + .56*s.w)*(.25 + .75*gp)*(.85 + .3*d.g), f); ns = mix(ns, s.xy*.9 + s2.xy*.5 + e*smoothstep(.14, .0, r1)*1.1 + (d.rg - .5)*.4, f); ah = mix(ah, gp, f); r = mix(r, mix(.84, .52, gWet0), f); }`}
      col = mix(col, ac*tn, q); gT = mix(gT, ns, q); h = mix(h, ah, q); gR = mix(gR, r, q); } }
    if (kt.a > .01) { float q = some(kt.a, icy(w, a.r*.45 + b.r*.55, px)); if (q > .01) { float lk = smoothstep(.03, .16, px), milk = smoothstep(.32, .70, icy(w, a.r*.35 + b.r*.35 + c.r*.30, px)), f = ${X.lean?`0.`:`smoothstep(.9, .15, px)`}, vein = 0., wall = smoothstep(.93, .70, n.y); vec2 g = vec2(0.); if (f > .01) { vec4 s = slab(wp*.125, vec4(gK*512., 0., 0.), e); vein = smoothstep(.10, .0, s.z/.125 + (c.r - .5)*.5); s = slab(wp*.5 + 9., vec4(gK*2048., 0., 0.), e); vein = max(vein, smoothstep(.05, .0, s.z/.5 + (d.g - .5)*.16)*.75*step(.35, s.w)); vein *= f; g = s.xy*.10*f; }
      ${X.lean?``:`if (n.y > .97) { vec4 s = slab(wp*.015625 + 3., vec4(gK*64., 0., 0.), e); float r = s.z/.015625 + (b.r - .5)*5. + (c.r - .5)*1.2, wd = max(.35, px*1.1); vein = max(vein, smoothstep(wd, wd*.25, abs(r))*min(1., .9*.35/wd + .25)); milk = clamp(milk + (s.w - .5)*.35, 0., 1.); }`}
      vec3 ic = mix(vec3(.085,.165,.225), vec3(.43,.475,.52), milk); ic = mix(ic, vec3(.10,.27,.40)*(.7 + .6*c.g), wall*.75); ic = mix(ic, vec3(.50,.54,.57), vein*.7); ic *= mix(.90 + .20*d.g, 1., lk); col = mix(col, ic*tn, q); gT = mix(gT, g + ((d.rg - .5)*.10 + (b.rg - .5)*.12)*(1. - lk), q); h = mix(h, .30 + .25*milk, q); gR = mix(gR, mix(.10, .34, milk), q); } }      // 얼음: 맑은 데는 깊고 푸르게, 공기가 밴 데는 희게, 금은 희게
  }`,nT=`
precision highp sampler2DArray;
uniform sampler2D tNoise, tMask, tRelief, tTone, tStone, tKit; uniform sampler2DArray tLand, tLandN; uniform vec3 landM[${X.lean?4:6}]; uniform vec4 sky4; ${Ew}
float gR, gHt, gSn, gSnow, gWet0, gOff, gCliff; vec2 gT, gDx, gDy; float gYx, gYy; vec4 gTone, gStone4, gKit;
vec4 maskAt(vec2 w){ return textureLod(tMask, (w + 2048.)/4096. + ${Sw(.5/1024)}, 0.); }
vec4 reliefAt(vec2 w){ return textureGrad(tRelief, (w + 2048.)/4096. + ${Sw(.5/2048)}, dFdx(w)/4096., dFdy(w)/4096.); }
void landPrep(vec2 w, float y){ sector(); gDx = dFdx(w); gDy = dFdy(w); gYx = dFdx(y); gYy = dFdy(y); gT = vec2(0.); gHt = .4; gSn = 0.; gR = .95; gCliff = 0.;
  vec2 q = (w + 2048.)/4096. + ${Sw(.5/512)}, W = abs(w + 4096.*gK); gTone = textureLod(tTone, q, 0.); gStone4 = textureLod(tStone, q, 0.); gKit = textureLod(tKit, q, 0.); gTone.rgb *= 3.; gStone4.rgb *= 3.; gSnow = max(sky4.z, gTone.a); gWet0 = sky4.x*gStone4.a; gOff = smoothstep(2048., 2240., max(W.x, W.y)); }
vec3 nz(vec2 w, float s, vec2 o){ return textureGrad(tNoise, w/s + o, gDx/s, gDy/s).rgb; }
/** 땅 그림: 2 m 네모를 두 방향·두 크기로 겹쳐 되풀이를 지운다. rgb 색/평균, a 높이. ns 는 결의 기울기 */
vec4 tile(vec2 w, int k, float pick, out vec2 ns){
${X.lean?`  vec2 g = w*.5, gx = gDx*.5, gy = gDy*.5; vec4 nn = textureGrad(tLandN, vec3(g, float(k)), gx, gy); vec2 s1 = nn.rg*2. - 1.004; ns = clamp(s1*vec2(1., -1.)/sqrt(max(.10, 1. - dot(s1, s1))), -2., 2.); return vec4(min(textureGrad(tLand, vec3(g, float(k)), gx, gy).rgb/landM[k], vec3(2.6)), nn.b); }
vec4 tile2(vec2 w, int k, float pick, out vec2 ns){
`:``}  const mat2 R = mat2(.788, -.616, .616, .788); vec2 a = w*.5, b = R*w*.413 + .37 + fract(mat2(${[.788,-.616,.616,.788].map(e=>Sw(xw(e*.413*4096))).join(`,`)})*gK), ax = gDx*.5, ay = gDy*.5, bx = R*gDx*.413, by = R*gDy*.413; float z = float(k);
  vec4 na = textureGrad(tLandN, vec3(a, z), ax, ay), nb = textureGrad(tLandN, vec3(b, z), bx, by); float t = smoothstep(.38, .62, pick + (nb.b - na.b)*.55);
  vec3 c = mix(textureGrad(tLand, vec3(a, z), ax, ay).rgb, textureGrad(tLand, vec3(b, z), bx, by).rgb, t)/landM[k];
  vec2 sa = na.rg*2. - 1.004, sb = nb.rg*2. - 1.004; sa = clamp(sa*vec2(1., -1.)/sqrt(max(.10, 1. - dot(sa, sa))), -2., 2.); sb = clamp(sb*vec2(1., -1.)/sqrt(max(.10, 1. - dot(sb, sb))), -2., 2.); ns = mix(sa, sb*R, t); return vec4(min(c, vec3(2.6)), mix(na.b, nb.b, t)); }
/** 갈라진 바위 덩이. p 의 한 칸이 덩이 하나, o 는 판의 위상. xy 덩이의 기울기, z 틈까지 거리(칸), w 덩이마다의 난수. e 는 틈 쪽으로 내려가는 방향 */
vec4 cell(mat2 a, mat2 b, vec2 k){ vec2 f = b*k, i = floor(f); return vec4(a*k + i, f - i); }
vec2 h22(vec2 p){ vec3 q = fract(p.xyx*vec3(.1031,.1030,.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz)*q.zy); }
vec4 slab(vec2 p, vec4 o, out vec2 e){ p += o.zw;
  vec2 i = floor(p), f = p - i, r0 = vec2(0.), c0 = vec2(0.); i += o.xy; float m = 9., z = 9.; e = vec2(1., 0.);
  for (int v = -1; v < 2; v++) for (int u = -1; u < 2; u++) { vec2 g = vec2(float(u), float(v)), r = g + .5 + (h22(i + g) - .5)*.78 - f; float q = dot(r, r); if (q < m) { m = q; r0 = r; c0 = i + g; } }
  for (int v = -1; v < 2; v++) for (int u = -1; u < 2; u++) { vec2 g = vec2(float(u), float(v)), r = g + .5 + (h22(i + g) - .5)*.78 - f, k = r - r0; float l = length(k); if (l < .001) continue; float q = dot(.5*(r0 + r), k/l); if (q < z) { z = q; e = k/l; } }
  return vec4(h22(c0 + 17.3) - .5, z, h22(c0 + 5.1).x); }
${eT}
/** 벼랑 낯의 큰 결: 가까이의 바위 덩이(slab)를 열 걸음 너비로 한 겹 더. 멀어져 잔 덩이가 꺼진 벼랑이 천처럼 밋밋해지지 않게 한다. q 는 가장자리를 깨는 잔 얼룩. x 턱(눈과 볕이 앉는다), y 틈의 그늘, z 앞뒤로 기운 몫, w 옆으로 도는 몫 */
vec4 crag(vec2 F, vec2 q, float px){ float o = smoothstep(1.5, .35, px), m = smoothstep(.45, .12, px); if (o < .01) return vec4(0.); vec2 e, P = vec2(F.x + F.y*.24, F.y*1.12 - F.x*.17) + (vec2(vast(F/vec2(27., 19.) + 3.), vast(F/vec2(23., 31.) + 9.)) - .5)*11. + (q - .5)*1.5; vec4 s = slab(P*vec2(.088, .185), vec4(0.), e); float r = s.z + (q.x - .5)*.12, on = smoothstep(.42, .62, s.w*.35 + vast(F/vec2(37., 23.) + 13.)*.65);
  float t = smoothstep(mix(.42, .26, m), .06, r)*smoothstep(.25, .80, e.y)*on, k = smoothstep(.10, .0, r)*m; return vec4(t, k*(1. - t)*.8, s.y*.9 + e.y*k*.5 - t*.8, s.x*1.1 + e.x*k*.5)*o; }
float some(float k, float q){ return smoothstep(0., .3, k*1.3 - smoothstep(.2, .8, q)); }      // 몫 k 만큼만 무리 지어 덮는다. 1 이면 다, 0 이면 없다
vec3 landColor(vec2 w, float y, vec3 n){
  vec4 k = maskAt(w); k.b = max(k.b, gCliff); vec3 a = ${ww(`w`,61)}, b = ${ww(`w`,13.7,.31)}, c = ${ww(`w`,3.1,.17)}, d = ${ww(`w`,.83)}, tn = gTone.rgb; float violet = smoothstep(1.4, 2., tn.b/max(tn.g, .05)), basalt = gKit.b*gOff; tn *= mix(vec3(1.), VIOLET, violet);
  float br = (a.g - .5)*.9 + (b.r - .5)*.5, wood = smoothstep(.26, .66, k.r + br*.35 + (c.r - .5)*.22), farm = smoothstep(.35, .65, k.g + br*.2), rock = smoothstep(.34, .58, k.b + (b.g - .5)*1.1 + (.80 - n.y)*.55), sand = smoothstep(.40, .60, k.a + br*.5), pick = c.g*.7 + b.b*.3; vec2 ns; vec4 t;
  float px = max(max(length(gDx), length(gDy)), max(abs(gYx), abs(gYy))*gOff), dry = smoothstep(.62, .46, gStone4.a)*gOff, arid = dry*(1. - farm);      // 비에 덜 젖는 지형일수록 풀 대신 흙과 자갈이 드러난다
  // 풀밭: 누렇게 시든 풀, 짙은 풀, 히스 덤불, 발굽에 뭉개진 흙
  vec3 grass = mix(vec3(.034,.046,.016), vec3(.100,.092,.042), smoothstep(.30,.72, a.r*.45 + b.r*.35 + c.g*.2)); grass = mix(grass, vec3(.052,.030,.022), smoothstep(.56,.70, a.r*.7 + b.g*.3)*(1. - farm)*.8); grass = mix(grass, vec3(.052,.070,.022)*(.8 + .5*b.r), farm*.65)*(.62 + .52*c.g);
  float mud = smoothstep(.60,.72, b.g*.5 + c.r*.5)*.85*(1. - arid), rs = max(rock, sand), h = 0.; vec3 col = vec3(0.); gT = vec2(0.);
  if (wood < .99 && rs < .99) { t = tile(w, 1, pick, ns); col = grass*mix(vec3(1.), t.rgb, .92); gT = ns; h = t.a;
    if (arid > .01) { vec2 n3; vec4 t3 = tile(w, 3, pick, n3); float gv = smoothstep(.46, .60, b.b*.5 + c.r*.3 + a.r*.2 + (t3.a - .5)*.15); vec3 e = mix(vec3(.052,.049,.029), vec3(.073,.068,.041), b.r)*(.74 + .52*c.g)*mix(vec3(1.), t3.rgb, .85); float r = .95; if (gv > .01) { vec2 n2; vec4 t2 = tile(w, 2, pick, n2); e = mix(e, vec3(.064,.059,.040)*t2.rgb, gv); n3 = mix(n3, n2, gv); t3.a = mix(t3.a, t2.a, gv); }
      float tuft = smoothstep(.56, .68, c.g*.5 + b.g*.3 + a.b*.2 + (h - .5)*.22 + .20*smoothstep(1.7, 2.2, tn.g/max(tn.b, .05))), q = arid*(1. - .80*tuft); col = mix(col, e, q); gT = mix(gT, n3, q); h = mix(h, t3.a, q); }      // 마른 풀은 무더기로만 남는다
    if (mud > .02) { t = tile(w, 3, pick, ns); float q = smoothstep(.25, .75, mud + (t.a - h)*.55 + .06); col = mix(col, vec3(.043,.035,.025)*t.rgb, q); gT = mix(gT, ns, q); h = mix(h, t.a, q); gR = mix(.94, mix(.94, .52, gWet0*smoothstep(.34,.12, t.a)), q); } }
  // 밭: 64 × 128 m 뙈기마다 이랑의 방향과 익은 빛깔이 조금씩 다르다. 색이 섬과 다른 지형에서만
  float odd = farm*gOff*smoothstep(.06, .30, max(abs(tn.r - 1.), abs(tn.b - 1.))); if (odd > .01) { vec2 fw = w + (b.rg - .5)*5., id = floor(fw/vec2(64., 128.)), g = fw/vec2(64., 128.) - id, r = h22(id + gK*vec2(64., 32.) + 3.7); float flood = smoothstep(1.3, 1.5, tn.g/max(tn.r, .05))*step(.42, r.y)*smoothstep(.978, .992, n.y), u = (r.x < .5 ? w.x : w.y)*(violet > .5 ? .5 : 1.) + (c.g - .5)*.16, s = cos(u*6.2831853), f = smoothstep(.34, .12, px*(violet > .5 ? .5 : 1.)), row = smoothstep(-.35, .55, s + (d.g - .5)*.9); vec2 gd = min(g, 1. - g)*vec2(64., 128.); float close = smoothstep(1.1, .20, px), edge = smoothstep(1.3, .5, min(gd.x, gd.y))*mix(.12, 1., close);      // 멀리서는 뙈기의 금과 빛깔 차이가 바둑판으로 보이지 않게 옅어진다
    vec3 q = col*mix(1.01, .80 + .42*r.y, .30 + .70*close); q = mix(q*1.02, q*mix(.52, mix(1.34, 1.12, violet), row), f*mix(.55, 1., violet)); q = mix(q, mix(vec3(.062,.050,.034)/max(tn, .3)*(.7 + .6*c.g), q*vec3(1.12,.92,1.22), mix(.72, row, f)), violet); q = mix(q, vec3(.040,.055,.020)*(.7 + .6*c.g)/max(tn, .3), edge); gT += (r.x < .5 ? vec2(1., 0.) : vec2(0., 1.))*sin(u*6.2831853)*mix(.22, .55, violet)*f*odd*(1. - edge);
    flood *= 1. - edge; q = mix(q, vec3(.024,.027,.018)/max(tn, .3)*(.8 + .4*c.g) + q*.35*smoothstep(.45, .8, row)*f, flood); gR = mix(gR, .08, flood*odd); gT *= 1. - .93*flood*odd; col = mix(col, q, odd); }      // 물 댄 논은 하늘이 비친다
  // 숲 바닥: 젖은 낙엽과 솔잎, 이끼. 나무 밑이라 어둡다
  if (wood > .01 && rs < .99) { t = tile(w, 0, pick, ns); float q = smoothstep(.22, .78, wood + (t.a - h)*.35), fall = smoothstep(1.25, 1.6, tn.r/max(tn.g, .05))*gOff; vec3 under = mix(vec3(.040,.033,.020), vec3(.025,.034,.011), smoothstep(.40,.62, b.r*.6 + c.r*.4)*(1. - fall))*(.70 + .50*c.g); if (fall > .01) under = mix(under, mix(vec3(.088,.026,.013), vec3(.104,.068,.020), smoothstep(.42, .62, d.r*.6 + c.b*.4))/max(tn, .3)*(.6 + .8*d.g), fall*smoothstep(.40, .56, d.b*.5 + c.r*.25 + b.g*.25)*.8);      // 갓 떨어진 붉은 잎과 누런 잎
    col = mix(col, under*t.rgb, q); gT = mix(gT, ns, q); h = mix(h, t.a, q); gR = mix(gR, .95, q); }
  col *= tn;
  // 바위: 갈라진 덩이와 틈의 이끼. 가파른 데는 결이 옆으로 누운 켜, 판판한 데는 넓은 판에 우묵한 자리마다 잔디와 부스러기가 고인다
  float bare = 0., ledge = 0., lo = .5;      // 가파른 바위의 몫, 눈이 앉을 턱, 벼랑 낯의 큰 얼룩
  if (rock > .01) { float steep = smoothstep(.80,.56, n.y + (b.g - .5)*.16), fine = ${X.lean?`0.`:`smoothstep(.22,.05, px)`}, h0 = .5, wet1 = 1. - .9*dry; vec3 rk = vec3(0.); vec2 rT = vec2(0.), wob = (textureLod(tNoise, w/29. + ${Cw(29)}, 4.).rg - .5)*3.4 + (textureLod(tNoise, w/7.3 + .4 + ${Cw(7.3)}, 4.).gb - .5)*.55, way = wob; vec4 q, q2; vec2 e;      // 틈은 큰 흐름만 따라 휜다
    float tint = (a.g - .5)*.60 + (c.r - .5)*.50 + (d.r - .5)*.60, pale = smoothstep(.57,.66, d.b*.55 + c.b*.45)*(1. - .85*max(dry, basalt)), spot = smoothstep(.60,.68, d.g*.5 + b.b*.5);
    if (steep > .01) { bool ex = abs(n.x) > abs(n.z); float u = ex ? w.y : w.x, id = .5, gap = .86, kn = .5; vec2 hd = normalize(n.xz + 1e-4), ax = ex ? vec2(0.,1.) : vec2(1.,0.), ku = vec2(ex ? gK.y : gK.x, 0.), fT = vec2(0.); vec4 cg = vec4(0.); float ti = tint, pa = pale, sp = spot;
      if (gOff > .01) { vec2 f = vec2(u, y), fx = vec2(ex ? gDx.y : gDx.x, gYx), fy = vec2(ex ? gDy.y : gDy.x, gYy); vec3 e2 = textureGrad(tNoise, f/4.3 + vec2(fract(ku.x*${Sw(xw(4096/4.3))}), .17), fx/4.3, fy/4.3).rgb; float bw = smoothstep(.3, .7, n.x*n.x/(n.x*n.x + n.z*n.z + 1e-5)); vec2 lp = vec2(0.), F1 = vec2(w.x + gK.x*4096., y), F2 = vec2(w.y + gK.y*4096., y); if (bw < .99) lp += scar(F1, px)*(1. - bw); if (bw > .01) lp += scar(F2, px)*bw; ${X.lean?``:`if (bw < .99) cg += crag(F1, e2.rg, px)*(1. - bw); if (bw > .01) cg += crag(F2, e2.rg, px)*bw; cg *= gOff*(1. - .65*smoothstep(1.2, 1.9, gStone4.r/max(gStone4.b, .05)));`} lo = lp.x; float l2 = lp.y;      // 큰 벼랑은 얼룩을 낯에 붙여 읽는다. 위에서 내려다본 얼룩은 벼랑에서 세로로 길게 늘어지고, 그림으로 읽은 얼룩은 멀리서 비늘처럼 되풀이된다
        ti = mix(ti, (l2 - .5)*.70 + (e2.r - .5)*.50 + (e2.g - .5)*.35, gOff); pa = mix(pa, smoothstep(.57,.66, e2.b*.55 + l2*.25 + .10)*(1. - .85*max(dry, basalt)), gOff); sp = mix(sp, smoothstep(.60,.68, e2.g*.5 + l2*.5), gOff); }
      if (fine > .01) { vec2 p = vec2(u + y*.22, y*1.15 - u*.16) + wob*vec2(.8,.42); q = slab(p*vec2(.42,.95), ${Tw([.42,-.152],[0,0],`ku`)}, e); q2 = slab(p*vec2(1.35,2.6) + 9., ${Tw([1.35,-.16*2.6],[0,0],`ku`)}, wob); float r = q.z + (d.g - .5)*.11 + (c.g - .5)*.10, r2 = q2.z + (d.r - .5)*.20 + (c.b - .5)*.12; gap = mix(gap, smoothstep(.0,.07, r)*(.50 + .50*smoothstep(.0,.10, r2)), fine); id = mix(.5, q.w*.65 + q2.w*.35, fine); kn = smoothstep(.12,.0, r); ledge = smoothstep(.20,.03, r)*smoothstep(.25,.80, e.y)*smoothstep(.42,.62, q.w*.6 + c.b*.5 + (b.r - .5)*.5)*fine;
        vec2 s2 = q.xy*1.0 + q2.xy*.55 + e*kn*.75 + wob*smoothstep(.12,.0, r2)*.5; fT = (ax*s2.x + hd*s2.y)*fine; }
      vec3 k3 = mix(vec3(.036,.037,.037), vec3(.108,.104,.094), clamp(.30 + .42*(id - .5) + ti, 0., 1.)); k3 = mix(k3, vec3(.150,.152,.128), pa*.42); k3 = mix(k3, vec3(.120,.078,.042), sp*.30); k3 *= .22 + .78*gap; vec2 dr = vec2((w.x - w.y)/7. + fract((gK.x - gK.y)*${Sw(xw(4096/7))}), y/70.); k3 *= mix(vec3(1.), vec3(.52,.51,.48), smoothstep(.54,.68, textureGrad(tNoise, dr, vec2((gDx.x - gDx.y)/7., gYx/70.), vec2((gDy.x - gDy.y)/7., gYy/70.)).r)*(.75 - .45*gOff)*wet1);      // 물 흘러내린 자국
      k3 *= gStone4.rgb; if (gOff > .01) { float up; k3 = strata(k3, y, a, b, mix(c.g, .5, smoothstep(.08, .4, px)), gStone4.r/max(gStone4.b, .05), max(abs(gYx), abs(gYy)), gOff, lo, up); fT += hd*(up*gOff + cg.z) + ax*cg.w*.9; k3 *= (1. - .62*cg.y)*(1. + .22*cg.x); ledge = max(ledge*mix(1., smoothstep(.44, .60, lo), gOff), cg.x*smoothstep(.95, .70, n.y)); }
      rk = mix(k3, vec3(.036,.046,.016)*(.7 + .6*d.g), smoothstep(.50,.66, b.r*.40 + c.g*.35 + (1. - gap)*.24 + n.y*.18 + .02)*.85*(1. - dry)*(1. - .8*gOff*smoothstep(.45, .1, n.y))); rT = fT + (d.rg - .5)*.40; h0 = gap; }
    bare = steep*rock; if (steep < .99) { const mat2 R = mat2(.860, -.510, .510, .860); float gap = .88, id = .5; vec2 fT = vec2(0.);
      if (fine > .01) { q = slab(R*(w + way)*vec2(.385,.77), ${Tw([.3311,-.3927],[.19635,.6622])}, e); float r = q.z*1.6 + (d.g - .5)*.15 + (c.g - .5)*.14; gap = mix(gap, smoothstep(.0,.085, r), fine); id = mix(.5, q.w, fine); fT = ((q.xy*.60 + e*smoothstep(.15,.02, r)*1.0)*R)*fine; }
      vec3 fl = mix(vec3(.040,.041,.040), vec3(.112,.107,.095), clamp(.34 + .40*(id - .5) + tint, 0., 1.)); fl = mix(fl, vec3(.158,.160,.134), pale*.55); fl = mix(fl*(.26 + .74*gap)*gStone4.rgb, vec3(.030,.038,.014)*mix(vec3(1.), gStone4.rgb, dry), (1. - gap)*smoothstep(.35,.55, c.g)*.8); fT += (d.rg - .5)*.35; float fh = .35 + .4*gap;
      t = tile(w, 2, pick, ns); float gv = smoothstep(.50,.60, b.g*.45 + c.b*.35 + a.r*.2 + (1. - gap)*.10 + (t.a - .5)*.18); fl = mix(fl, vec3(.062,.058,.050)*t.rgb*gStone4.rgb, gv); fT = mix(fT, ns, gv); fh = mix(fh, t.a, gv);
      t = tile(w, 1, pick, ns); float tf = smoothstep(.45,.56, b.r*.45 + a.b*.35 + c.r*.2 + (1. - gap)*.14 + (t.a - .5)*.20)*(1. - .85*max(dry, basalt)); fl = mix(fl, grass*t.rgb*tn, tf); fT = mix(fT, ns, tf); fh = mix(fh, t.a, tf);
      rk = mix(fl, rk, steep); h0 = mix(fh, h0, steep); rT = mix(fT, rT, steep); }
    col = mix(col, rk, rock); h = mix(h, h0, rock); gT = mix(gT, rT, rock); gR = mix(gR, mix(.66, .90, gOff*(1. - gWet0)), rock); }
  if (sand > .01) { float tide = smoothstep(1.7, .35, y + (a.g - .5)*.8); vec3 sd = mix(vec3(.150,.122,.084), vec3(.098,.080,.058), c.r)*(.80 + .4*d.g); sd = mix(sd, vec3(.060,.052,.042), tide); sd = mix(sd, vec3(.030,.030,.022), smoothstep(.63,.70, b.g)*smoothstep(3.4,1.2, y)*.8); t = tile(w, 2, pick, ns); float q = 1. - gKit.r; sd *= mix(vec3(1.), t.rgb, .35*(1. - tide*.5)*(.35 + .65*q)); col = mix(col, sd*tn, sand); gT = mix(gT, ns*.45*q, sand); gR = mix(gR, mix(.80, .30, tide*gWet0), sand); }
${tT}
  gHt = h; float lie = smoothstep(.04, .45, px)*gOff, bs = mix(b.r, nz(vec2(w.x + w.y, w.x - w.y), 64., vec2(.37)).r, gOff), snow = gTone.a > sky4.z ? max(sky4.z, mix(gTone.a, swept(gTone.a, drift(w, n, mix(b.r, .5, smoothstep(.02, .10, px)))), gOff)) : gSnow; col = mix(col, calm(col), gOff); if (gKit.a*gOff > .01) { snow *= 1. - .85*some(gKit.a, icy(w, a.r*.45 + b.r*.55, px))*smoothstep(.36, .56, icy(w + 517., bs*.7 + b.r*.3, px)); }      // 바람이 쓸어 간 자리에는 얼음이 드러난다
  col *= mix(1.42, 1., gWet0);
  bs = mix(bs, lo, bare*gOff); gSn = smoothstep(.02 - .22*lie, .30 + .22*lie, snow*1.34 - mix(mix(h, .42, gOff*smoothstep(.004, .03, px)*.9), 1.02 - .85*ledge - .7*(bs - .5), bare)*.55 - (1. - n.y)*1.5 - wood*.16 + (c.g - .5)*.35*(1. - .8*lie)*(1. - .7*gOff))*step(.001, gSnow); vec3 sc = vec3(.45,.472,.495)*(.74 + .24*c.g + .14*d.r + .14*h); float old = smoothstep(.3, .8, gTone.a);      // 늘 쌓인 눈: 바람이 다진 결과 얼음 알갱이의 반짝임
  if (old*gSn > .01) { float f = smoothstep(.6, .08, px); const mat2 D = mat2(.03125, .125, .03125, -.125); vec2 g = (textureGrad(tNoise, D*w + .13, D*gDx, D*gDy).rg - .5)*vec2(1., .8); vec2 gl = floor(w*48.); float sp = step(.9965, h22(mod(gl, 4096.)).x)*smoothstep(.018, .006, px)*sky4.w; sc = sc*(1. + (g.x*.16 + (b.b - .5)*.10)*old) + sp*old*.9; gT = mix(gT, gT*.4 + (g.x*vec2(.35) + g.y*vec2(.45, -.45))*f, old*gSn); }
  col = mix(col, sc, gSn); gT *= 1. - .72*gSn*(1. - .6*old); gR = mix(gR, .88, gSn); return col; }`,rT=`
uniform sampler2D scene4; uniform mat4 projM;
vec4 mirror(vec3 v, vec3 n, float spread){ vec3 R = reflect(-v, n), sum = vec3(0.); float w = 0.; for (int i = 0; i < ${X.mirror}; i++) { float k = ${X.mirror===9?`float(i)`:`(float(i) + .5)*${(9/X.mirror).toFixed(4)} - .5`}; vec3 d = normalize(R + vec3((fract(k*.618 + .3) - .5)*spread*1.5, (k - 3.)*spread*.27, 0.)); vec4 c = projM*vec4(d*200., 1.); vec2 q = c.xy/c.w*.5 + .5; if (c.w < 0. || q.x < .01 || q.x > .99 || q.y < .01 || q.y > .99) continue; vec4 t = texture2D(scene4, q); sum += t.rgb; w += t.a; } return vec4(sum/max(w, .01), smoothstep(.3, 3., w*${(9/X.mirror).toFixed(4)})); }`,iT=`
vec4 carMirror(vec3 p, vec3 R, float rough){ if (R.y < .01 || dot(p.xz, p.xz) > 150.) return vec4(0.); vec3 h = vec3(.93, .50, 2.22), c = vec3(0., .66, 0.), i = 1./(abs(R) + 1e-5)*sign(R + 1e-7), a = (c - h - p)*i, b = (c + h - p)*i, lo = min(a, b), hi = max(a, b); float t = max(max(lo.x, lo.y), lo.z), e = min(min(hi.x, hi.y), hi.z);
  float near = max(t, 0.); vec3 q = p + R*(t > 0. && t < e ? t : max(dot(c - p, R), .05)); float s = .02 + rough*near*.9 + .015; vec2 d = vec2(abs(q.x) - .93 + .30*smoothstep(.75, 1.2, q.y), abs(q.z) - 2.22 + .9*smoothstep(.85, 1.2, q.y)); float al = smoothstep(s, -s, d.x)*smoothstep(s, -s, d.y)*smoothstep(1.17 + s, 1.17 - s, q.y)*smoothstep(.16 - s*.5, .16 + s, q.y)*step(0., e);
  vec3 col = mix(vec3(.012,.012,.012), vec3(.010,.040,.028), smoothstep(.38,.52, q.y)); float back = smoothstep(-1.95, -2.15, q.z), front = smoothstep(1.9, 2.1, q.z), w = .028 + s; col += vec3(1.7,.045,.030)*back*.028/w*exp(-pow(abs(q.y - .80)/w, 2.))*smoothstep(.86 + s, .84 - s, abs(q.x))*(2.2 + 3.*lamps.w); { float x = (abs(q.x) - .66)/(.09 + s), y = (q.y - .62)/(.05 + s); col += vec3(1.,.95,.86)*front*lamps.x*6.*(.0045/((.09 + s)*(.05 + s)))*exp(-x*x - y*y); }
  return vec4(col, al); }`,aT=`
uniform vec4 lamps; float beam(vec3 p){ float s = 0.; for (int i = 0; i < 2; i++) { vec2 d = vec2(p.x - (i == 0 ? .66 : -.66), p.z - 1.95); float r = length(d), a = atan(d.x, d.y); s += exp(-a*a*18.)*smoothstep(1.2, 7., r)/(1. + r*r*.0045)*smoothstep(75., 30., r); } return s*lamps.x*smoothstep(3.6 + .10*p.z, 1.6 + .06*p.z, abs(p.y)); }
/** 차에서 나온 빛이 땅에 닿은 몫: 전조등과, 부스터 불꽃의 주황빛 */
vec3 carlight(vec3 p){ vec3 d = p - vec3(0., .34, -2.55); float q = dot(d*vec3(1., 1., .62), d); return vec3(1.,.93,.80)*beam(p)*2.6 + vec3(1.,.40,.085)*lamps.y*11.*exp(-q*.42)/(1. + q*1.3)*smoothstep(-.6, -2.3, p.z); }`,oT=25600,sT=(()=>{let e=[new Float32Array(oT),new Float32Array(oT)],t=5,n=()=>(t=t*16807%0x7fffffff)/0x7fffffff;for(let t=0;t<150;t++){let r=.035*(5/.035)**((t+n())/150),i=Math.max(1,Math.round(r*640)),a=r*Math.log(5/.035)/150,o=Math.sqrt(512e-6*(r/.1)**-2*a)*Math.exp(-((r*.12*2)**2)),s=1/(1+(r/.35)**2),c=n()*6.283;for(let t=0;t<2;t++){let r=n()*6.283,a=i*2*Math.PI/oT;for(let n=0;n<oT;n++)e[t][n]+=o*(Math.sqrt(s)*Math.sin(a*n+c)+Math.sqrt(1-s)*Math.sin(a*n+r))}}return e})(),cT=(e,t)=>{let n=(e/.025%oT+oT)%oT,r=Math.floor(n),i=n-r,a=sT[t>0?0:1];return a[r]*(1-i)+a[(r+1)%oT]*i},lT=(e=0,t=0,n=0)=>new U(e,t,n),uT=()=>new wn,dT=Math.PI/180,fT=22*dT,pT=lT(.36,.74,.36),mT=.163,hT=.285,gT=.262,_T=.5387949999999999,vT=uT().setFromAxisAngle(lT(1,0,0),fT),yT=vT.clone().invert(),bT=lT(0,0,1),xT={hub:pT.clone(),tilt:vT.clone(),wide:0,shift:[0,0]};function ST(e=pT,t=fT,n=mT,r=73,i=64){xT.hub.copy(e),xT.tilt.setFromAxisAngle(lT(1,0,0),t),xT.wide=n-mT,xT.shift=[(r-73)*dT,(i-64)*dT]}function CT(e,t,n,r){let i=lT().subVectors(t,e),a=i.length(),o=Math.min(a,.5429999999999999);i.divideScalar(a);let s=(hT*hT-gT*gT+o*o)/(2*o),c=Math.sqrt(Math.max(hT*hT-s*s,0));return r.copy(n).addScaledVector(i,-n.dot(i)).normalize().multiplyScalar(c).addScaledVector(i,s).add(e)}function wT(e,t,n){let r=lT().copy(t).addScaledVector(e,-t.dot(e)).normalize();return n.setFromRotationMatrix(new K().makeBasis(e,r,lT().crossVectors(e,r)))}function TT(e,t,n){let r=t.clone().multiply(e.clone().invert()),i=2*Math.atan2(r.x*n.x+r.y*n.y+r.z*n.z,r.w);return i>Math.PI?i-2*Math.PI:i<-Math.PI?i+2*Math.PI:i}var ET=class{side;s0;e0=lT();w0;f0=lT();d0=lT();pole;restU=uT();restF=uT();wl;fl=lT();cl;tl;ol;s=lT();e=lT();w=lT();du=lT();df=lT();qu=uT();qf=uT();tw=new H;slide=lT();cuff=new G(1,0,0,0);roll=uT();rollAt=lT();bend=0;constructor(e,t){this.side=e;let n=t*dT,r=Math.sin(n),i=Math.cos(n),a=lT(e*r,i,0),o=lT(-e*i,r,0);this.cl=a.clone().multiplyScalar(mT),this.tl=o,this.ol=a,this.wl=this.cl.clone().addScaledVector(a,.0445).addScaledVector(o,-.044).add(lT(0,0,-.079));let s=e=>e.clone().applyQuaternion(vT).add(pT);this.w0=s(this.wl),this.s0=lT(.36+e*.164,.794,-.18),this.pole=lT(e*.75,-1,-.15),CT(this.s0,this.w0,this.pole,this.e0),this.f0.subVectors(this.e0,this.w0).normalize(),this.d0.subVectors(this.e0,this.s0).normalize(),this.fl.copy(this.f0).applyQuaternion(yT);let c=lT().crossVectors(this.d0,this.f0);wT(this.d0,c,this.restU),wT(this.f0,c,this.restF),this.solve(0,lT())}solve(e,t){let n=e*this.side,r=.15,i=e=>.5*(Math.hypot(e,r)+e-r),a=this.side*54*dT*Math.tanh(i(n)/1.05),o=-this.side*72*dT*Math.tanh(i(-n)/.95),s=uT().setFromAxisAngle(this.tl,a),c=uT().setFromAxisAngle(bT,-this.side*xT.shift[+(this.side>0)]),l=lT().copy(this.cl).addScaledVector(this.ol,xT.wide),u=xT.tilt.clone().multiply(uT().setFromAxisAngle(bT,e)).multiply(c),d=u.clone().multiply(s).multiply(yT),f=this.w.copy(this.wl).sub(this.cl).applyQuaternion(s).add(l).applyQuaternion(u).add(xT.hub),p=this.s.copy(this.s0).add(t),m=lT().subVectors(f,p),h=m.length()-_T;this.slide.set(0,0,0),h>-.03&&(this.slide.copy(m).normalize().multiplyScalar(h>.03?h:(h+.03)**2/.12),p.add(this.slide));let g=m.subVectors(f,p).normalize();CT(p,f,lT().copy(this.pole).addScaledVector(g,-this.pole.dot(g)).normalize().applyQuaternion(uT().setFromAxisAngle(g,o)),this.e),this.du.subVectors(this.e,p).normalize(),this.df.subVectors(this.e,f).normalize();let _=lT().crossVectors(this.du,this.df),v=wT(this.du,_,uT()).multiply(this.restU.clone().invert()),y=wT(this.df,_,uT()).multiply(this.restF.clone().invert());this.qu.setFromUnitVectors(this.d0,this.du),this.tw.x=TT(this.qu,v,this.du),this.qf.copy(y);let b=lT().copy(this.f0).applyQuaternion(d),x=uT().setFromUnitVectors(b,this.df);this.bend=b.angleTo(this.df),this.tw.y=TT(y,x.multiply(d),this.df),this.roll.copy(c).multiply(s),this.rollAt.copy(this.cl).applyQuaternion(s).negate().add(l).applyQuaternion(c);let S=lT().copy(this.df).applyQuaternion(d.clone().invert()).applyQuaternion(yT),C=lT().crossVectors(this.fl,S),w=C.length();w>1e-5?C.divideScalar(w):C.set(1,0,0),this.cuff.set(C.x,C.y,C.z,Math.atan2(w,this.fl.dot(S)))}},eE=[new ET(-1,73),new ET(1,64)],tE=(e,t)=>t.set(e.x,e.y,e.z,e.w),nE=e=>({value:eE.map(e)}),rE={armS0:nE(e=>e.s0),armE0:nE(e=>e.e0),armS:nE(e=>e.s),armE:nE(e=>e.e),armU:nE(e=>e.du),armF:nE(e=>e.df),armQu:nE(()=>new G),armQf:nE(()=>new G),armTw:nE(e=>e.tw),armSlide:nE(e=>e.slide)},iE={cuffAt:nE(e=>e.wl),cuffTo:nE(e=>e.fl),cuffQ:nE(e=>e.cuff)};function aE(e,t){eE.forEach((n,r)=>{n.solve(e,t),tE(n.qu,rE.armQu.value[r]),tE(n.qf,rE.armQf.value[r])})}aE(0,lT());var oE=`vec3 armQ(vec4 q, vec3 v){ return v + 2.*cross(q.xyz, cross(q.xyz, v) + q.w*v); } vec3 armR(vec3 k, float a, vec3 v){ float s = sin(a), c = cos(a); return v*c + cross(k, v)*s + k*dot(k, v)*(1. - c); }`;function sE(e){let t=e.onBeforeCompile,n=e.customProgramCacheKey();e.customProgramCacheKey=()=>n+`cuff`+JSON.stringify(e.defines??{}),e.onBeforeCompile=(n,r)=>{t.call(e,n,r),Object.assign(n.uniforms,iE),n.vertexShader=n.vertexShader.replace(`#include <common>`,`#include <common>
uniform vec3 cuffAt[2], cuffTo[2]; uniform vec4 cuffQ[2]; vec3 cuffP; ${oE}`).replace(`#include <beginnormal_vertex>`,`#include <beginnormal_vertex>
{ int i = position.x < 0. ? 0 : 1; vec3 q = position - cuffAt[i]; float a = cuffQ[i].w*smoothstep(-.030, .034, dot(q, cuffTo[i])); cuffP = cuffAt[i] + armR(cuffQ[i].xyz, a, q); objectNormal = armR(cuffQ[i].xyz, a, objectNormal); }`).replace(`#include <project_vertex>`,`transformed = cuffP;
#include <project_vertex>`)}}var cE=`Bahnschrift, "Avenir Next Condensed", sans-serif-condensed, "DIN Alternate", "Arial Narrow", Arial, sans-serif`,lE=`#e9e9e4`,uE=`#8d8f8b`,dE=`#26282a`,fE=`#ff3a26`,pE=`#f0a63a`,mE=`#58c46a`,hE=(e,t,n,r,i,a=lE,o=`left`,s=600)=>{e.font=`${s} ${i}px ${cE}`,e.fillStyle=a,e.textAlign=o,e.textBaseline=`alphabetic`,e.fillText(t,n,r)},gE=(e,t,n,r,i,a,o,s=dE)=>{e.fillStyle=s,e.fillRect(t,n,r,i),e.fillStyle=o,e.fillRect(t,n,r*Math.max(0,Math.min(1,a)),i)};function _E(e,t){let n=.86;for(let r=0;r<40;r++){let i=r/40;e.fillStyle=i<t.rpm?i>n?fE:i>.38&&i<.72?mE:lE:i>n?`#3a1512`:dE;let a=34+46*i;e.fillRect(36+r*21,142-a,14,a)}for(let t=0;t<=4;t++)hE(e,String(6+t*4),36+t*210,176,26,uE,`center`,500);hE(e,`x100 rpm`,880,60,24,uE,`right`,500),hE(e,String(Math.round(t.speed)),330,408,230,lE,`right`,700),hE(e,`km/h`,346,408,44,uE,`left`,500),e.fillStyle=`#3a3c3e`,e.fillRect(458,214,3,226),hE(e,`GEAR`,346,262,30,uE,`left`,500),hE(e,t.gear,346,346,84,pE,`left`,700),[[`BOOST`,`${(Math.max(0,t.power??0)*2.9*Math.min(1,t.rpm*1.8)).toFixed(1)} bar`,Math.max(0,t.power??0)*Math.min(1,t.rpm*1.8),lE],[`OIL`,`${(2.4+2.6*Math.min(1,t.rpm*1.4)).toFixed(1)} bar`,.42+.4*Math.min(1,t.rpm*1.4),lE],[`WATER`,`${t.water}°`,(t.water-40)/80,lE],[`AIR`,`8.4 bar`,.82,lE]].forEach(([t,n,r,i],a)=>{let o=246+a*58;hE(e,t,486,o,27,uE,`left`,500),hE(e,n,884,o,34,lE,`right`),gE(e,486,o+10,398,9,r,i)})}var vE=(e,t,n)=>{e.fillStyle=n,e.beginPath();for(let n=0;n<t.length;n+=2)e.lineTo(t[n],t[n+1]);e.closePath(),e.fill()},yE={rig:_E,mono:function(e,t){for(let n=0;n<15;n++)e.fillStyle=t.rpm>.52+n*.03?n<5?mE:n<10?fE:`#4f7dff`:`#1b1c1d`,e.beginPath(),e.arc(66+n*55.7,44,19,0,7),e.fill();e.fillStyle=`#141516`,e.fillRect(330,88,252,300),hE(e,t.gear,456,352,330,lE,`center`,700),hE(e,String(Math.round(t.speed)),300,214,132,lE,`right`,700),hE(e,`km/h`,300,254,32,uE,`right`,500),hE(e,t.lap,884,190,86,lE,`right`,700),hE(e,`LAP`,612,128,30,uE,`left`,500),hE(e,`${t.water}°`,884,300,64,pE,`right`),hE(e,`WATER`,612,300,30,uE,`left`,500),hE(e,String(Math.round(4e3+t.rpm*8800)),300,358,64,lE,`right`),hE(e,`rpm`,300,388,26,uE,`right`,500);let n=t.charge??0;hE(e,`BOOST`,30,454,34,uE,`left`,500),gE(e,150,420,600,40,n,mE),hE(e,`${Math.round(n*100)}%`,884,456,48,lE,`right`)},amp:function(e,t){let n=t.power??0;[`P`,`R`,`N`,`D`].forEach((n,r)=>hE(e,n,40+r*48,66,40,n===(t.gear===`R`?`R`:`D`)?lE:`#4a4c4d`,`left`,600)),hE(e,`86%`,872,66,40,lE,`right`,500),e.strokeStyle=uE,e.lineWidth=3,e.strokeRect(706,36,78,32),e.fillStyle=uE,e.fillRect(785,45,5,14),e.fillStyle=mE,e.fillRect(711,41,58,22),hE(e,String(Math.round(t.speed)),456,318,270,lE,`center`,400),hE(e,`km/h`,456,366,36,uE,`center`,400),e.fillStyle=dE,e.fillRect(56,410,800,10),e.fillStyle=uE,e.fillRect(302,402,3,26),n<0?(e.fillStyle=mE,e.fillRect(304+n*248,410,-n*248,10)):(e.fillStyle=n>.85?pE:lE,e.fillRect(304,410,n*552,10)),hE(e,`되감기`,56,456,26,uE,`left`,400),hE(e,`출력`,856,456,26,uE,`right`,400)},wedge:function(e,t){for(let n=0;n<38;n++){let r=n/38,i=r<t.rpm,a=40+n*21.6,o=44+30*r;vE(e,[a+12,104-o,a+27,104-o,a+15,104,a,104],i?r>.9?fE:r>.76?pE:lE:r>.9?`#3a1512`:dE)}for(let t=1;t<=8;t++)hE(e,String(t),46+(t*1e3-950)/7550*820,140,28,t>7?fE:uE,`center`,500);let n=(t,n,r)=>vE(e,[456-t,282,456-t+n*.5,282-n,456+t-n*.5,282-n,456+t,282,456+t-n*.5,282+n,456-t+n*.5,282+n],r);n(138,116,`#3a3c3e`),n(132,111,`#141516`),hE(e,t.gear,456,350,190,lE,`center`,700),hE(e,String(Math.round(t.speed)),296,316,142,lE,`right`,700),hE(e,`km/h`,296,362,34,uE,`right`,500),hE(e,String(Math.round(95+t.rpm*755)*10),296,200,40,uE,`right`,500),[[`LAP`,t.lap],[`WATER`,`${t.water}°`],[`OIL`,`${t.water+9}°`]].forEach(([t,n],r)=>{let i=214+r*66;hE(e,t,624,i,28,uE,`left`,500),hE(e,n,878,i,50,lE,`right`,600),e.fillStyle=`#26282a`,e.fillRect(624,i+16,254,3)});let r=t.charge??0;hE(e,`BOOST`,34,452,30,uE,`left`,500);for(let t=0;t<30;t++){let n=142+t*24.6;vE(e,[n+9,424,n+27,424,n+18,452,n,452],r*30>t?pE:dE)}}};function bE(e,t,[n,r],i){let a=Math.min(n/912,r/480);t.setTransform(1,0,0,1,0,0),t.fillStyle=`#050607`,t.fillRect(0,0,n,r),t.setTransform(a,0,0,a,(n-912*a)/2,(r-480*a)/2),(yE[e]??_E)(t,i)}var xE=4096,SE=2048,CE=`Bahnschrift, "Avenir Next Condensed", sans-serif-condensed, "DIN Alternate", "Arial Narrow", Arial, sans-serif`,wE={black:`#0b0b0d`,red:`#5e0f0d`,white:`#7d7a72`,primer:`#5c5a55`,shell:`#1c1a18`},TE=e=>xE/2-e/360*xE,EE=e=>(.5-e/180)*SE,eD=null;function tD(){if(eD)return eD;let e=e=>{let t=document.createElement(`canvas`);t.width=xE,t.height=SE;let n=t.getContext(`2d`);return n.fillStyle=e,n.fillRect(0,0,xE,SE),n.lineJoin=n.lineCap=`round`,n},t=e(wE.black),n=e(`rgb(0,0,128)`),r=20261222,i=()=>(r=Math.imul(r,1664525)+0x3c6ef35f>>>0)/4294967296,a=e=>{e(t),t.save(),t.translate(xE,0),t.scale(-1,1),e(t),t.restore()},o=(e,t,n=!0)=>{t=t.map(([e,t])=>[TE(e),EE(t)]),n?e.moveTo(...t[0]):e.lineTo(...t[0]);for(let n=1;n<t.length-1;n++){let r=n<t.length-2?[(t[n][0]+t[n+1][0])/2,(t[n][1]+t[n+1][1])/2]:t[n+1];e.quadraticCurveTo(t[n][0],t[n][1],r[0],r[1])}t.length===2&&e.lineTo(...t[1])},s=(e,t)=>{e.beginPath(),t.forEach(([t,n],r)=>r?e.lineTo(TE(t),EE(n)):e.moveTo(TE(t),EE(n))),e.closePath()};{let e=t.getImageData(0,0,xE,SE),n=e.data,r=(e,t,n)=>{let r=Math.max(0,Math.min(1,(e-t)/(n-t)));return r*r*(3-2*r)},i=(e,t)=>{let n=Math.sin(e*127.1+t*311.7)*43758.5453;return n-Math.floor(n)};for(let e=0;e<SE;e++){let t=Math.PI*(.5-(e+.5)/SE),a=(t/Math.PI+.5)*86,o=Math.floor(a),s=a-o,c=Math.max(6,2*Math.round(66*Math.cos(((o+.5)/86-.5)*Math.PI))),l=Math.cos(t);for(let a=0;a<xE;a++){let u=(e*xE+a)*4,d=(a/xE+.5*(o&1)/c)*c,f=Math.floor(d)%c,p=d-Math.floor(d),m=i(o,f),h=!(f+o&1),g=.5+.5*Math.sin((h?s*6.4:p*8.2)*6.283+m*9),_=r(Math.min(p,1-p,s*.8,(1-s)*.8),0,.05),v=(h?25+15*m*m:13+5*m)*(.9+.1*g)*(.55+.45*_),y=v,b=v,x=v*1.03,S=(.5-(a+.5)/xE)*2*Math.PI,C=Math.abs(Math.sin(S))*l*(128+24*Math.max(0,Math.cos(S))*l),w=t*57.2958,T=r(C,43.6,44.2)*r(57.6,C,C+.6)*r(w,3,4),E=r(C,59.4,59.9)*r(61.6,C,C+.5)*r(w,3,4);y+=(157-y)*T,b+=(160-b)*T,x+=(150-x)*T,y+=(126-y)*E,b+=(26-b)*E,x+=(22-x)*E,n[u]=y,n[u+1]=b,n[u+2]=x}}t.putImageData(e,0,0)}a(e=>{let t=[[22,-58],[44,-41],[66,-25],[92,-11],[120,-3],[150,1],[180,2]];e.fillStyle=wE.red,e.beginPath(),o(e,t),e.lineTo(TE(180),EE(-60)),e.lineTo(TE(22),EE(-60)),e.closePath(),e.fill(),e.strokeStyle=wE.white,e.lineWidth=7,e.beginPath(),o(e,t),e.stroke(),e.fillStyle=`#7e1a16`,s(e,[[36,-44.5],[78,-29],[92,-33],[104,-23],[150,-17],[180,-18],[180,-27],[150,-27],[116,-33],[103,-43],[86,-39.5]]),e.fill(),e.fillStyle=`#2a0706`,s(e,[[52,-42],[80,-34.5],[91,-37.5],[101,-30],[150,-21],[180,-21.5],[180,-23.5],[150,-24],[114,-33.5],[103,-40],[88,-37.8]]),e.fill(),e.fillStyle=wE.black,e.fillRect(TE(180),EE(-52),TE(0)-TE(180),SE),e.strokeStyle=wE.white,e.lineWidth=6,e.beginPath(),e.moveTo(TE(180),EE(-51.5)),e.lineTo(TE(26),EE(-51.5)),e.stroke()}),n.fillStyle=`rgb(225,70,128)`,s(n,[[-22,-60],[-44,-42],[-64,-27],[-64,0],[64,0],[64,-27],[44,-42],[22,-60]]),n.fill();let u=(e,n,r,i,a,o=0)=>{t.save(),t.translate(TE(n),EE(r)),t.rotate(o),t.font=`700 ${i}px ${CE}`,t.letterSpacing=`${i*.06}px`,t.textAlign=`center`,t.textBaseline=`middle`,t.fillStyle=a,t.fillText(e,0,0),t.restore()};u(`CAPELINE`,111,4,44,`#8d8b83`,-.06),u(`CAPELINE`,-111,4,44,`#8d8b83`,.06),u(`CAPELINE`,180,-7,54,wE.white),u(`CAPELINE`,-180,-7,54,wE.white);for(let e of[1,-1])t.save(),t.translate(TE(152*e),EE(-9)),t.rotate(.06*e),t.fillStyle=`rgba(20,16,12,.55)`,t.fillRect(-49,-29,100,60),t.fillStyle=`#8f8d84`,t.beginPath(),t.moveTo(-46,-26),t.lineTo(46,-26),t.lineTo(46,14),t.lineTo(33,26),t.lineTo(-46,26),t.closePath(),t.fill(),t.fillStyle=`#26241f`,t.font=`700 17px ${CE}`,t.textAlign=`center`,t.fillText(`TYPE C-27`,0,-5),t.font=`400 13px ${CE}`,t.fillText(`SER. 004127`,0,14),t.restore();let d=Array.from({length:16384},i),f=(e,t)=>{let n=Math.floor(e),r=Math.floor(t),i=e-n,a=t-r,o=(e,t)=>d[(t%128+128)%128*128+(e%128+128)%128];return(o(n,r)*(1-i)+o(n+1,r)*i)*(1-a)+(o(n,r+1)*(1-i)+o(n+1,r+1)*i)*a},p=(e,t,n,r,i,a,o,s)=>{e.strokeStyle=o,e.lineWidth=s,e.beginPath(),e.moveTo(t,n),e.quadraticCurveTo(t+Math.cos(i)*r*.5-Math.sin(i)*a,n+Math.sin(i)*r*.5+Math.cos(i)*a,t+Math.cos(i)*r,n+Math.sin(i)*r),e.stroke()};for(let e=0;e<5200;e++){let e=i()*xE,t=SE*(.1+.74*i()),r=i();p(n,e,t,20+150*r*r,i()*6.28,(i()-.5)*24,`rgba(0,${120+110*i()},128,${.1+.32*i()})`,1+i()*1.3)}for(let e=0;e<46;e++){let e=i()*xE,r=EE(-46+100*i()),a=3+Math.floor(i()*6),o=(i()-.5)*.9,s=60+190*i();for(let c=0;c<a;c++){let l=(c-a/2)*(3+3*i()),u=s*(.5+i()*.5),d=i()<.5?`rgba(150,146,138,.35)`:`rgba(30,27,24,.45)`;p(t,e+i()*14,r+l,u,o,5,d,1.2+i()*1.8),p(n,e+i()*14,r+l,u,o,5,`rgba(90,220,90,.7)`,1.5+i()*2)}}let m=(e,r,a)=>{let o=7+Math.floor(i()*5),s=Math.max(.35,Math.cos((.5-r/SE)*Math.PI)),c=Array.from({length:o},()=>.55+.75*i()),l=(t,n,i)=>{t.fillStyle=i,t.beginPath(),c.forEach((i,c)=>{let l=c/o*6.283,u=e+Math.cos(l)*a*n*i/s,d=r+Math.sin(l)*a*n*i;c?t.lineTo(u,d):t.moveTo(u,d)}),t.closePath(),t.fill()};l(t,1.15,`rgba(24,20,16,.6)`),l(t,1,wE.primer),a>4.5&&l(t,.55,wE.shell),l(n,1,`rgb(255,200,96)`)};for(let e=0;e<210;e++){let e=i()<.62?(i()-.5)*150:i()*360-180,t=-50+110*i()**1.25,n=1.2+4.6*i()**5;m((TE(e)%xE+xE)%xE,EE(t),n)}for(let e=0;e<300;e++)m(i()*xE,EE(-50.5+2.2*(i()-.5)),1.6+6*i()**2.5);for(let[e,t]of[[64,4],[-64,4],[88,24],[-92,30],[165,47],[-160,45],[178,44]])for(let n=0;n<16;n++)m(TE(e+(i()-.5)*9),EE(t+(i()-.5)*5),1.5+7*i()**3);let h=t.getImageData(0,0,xE,SE),g=n.getImageData(0,0,xE,SE),_=h.data,v=g.data;for(let e=0;e<SE;e++){let t=90-e/SE*180,n=Math.max(0,Math.min(1,(-34-t)/18)),r=Math.max(0,Math.min(1,(t-20)/50));for(let t=0;t<xE;t++){let a=(e*xE+t)*4,o=t/xE*128,s=e/SE*128/2,c=f(o*.5,s*.5),l=f(o*2+9,s*2+4),u=f(o*9,s*9+31),d=i(),p=Math.max(0,c*.6+l*.55-.52)*(.35+.65*u)*(.3+.35*n+.3*r);d>.9965&&(p+=.35*i());let m=1-.13*l-.05*u,h=(_[a]*.3+_[a+1]*.59+_[a+2]*.11)*.1*r;_[a]=(_[a]*(1-.1*r)+h)*m*(1-p)+104*p,_[a+1]=(_[a+1]*(1-.1*r)+h)*m*(1-p)+94*p,_[a+2]=(_[a+2]*(1-.1*r)+h)*m*(1-p)+78*p,v[a+1]=Math.min(255,v[a+1]+20+62*Math.max(0,l*.6+c*.7-.5)+330*p)}}t.putImageData(h,0,0),n.putImageData(g,0,0);let y=(e,t)=>{let n=new cu(e.canvas);return t&&(n.colorSpace=yt),n.wrapS=c,n.wrapT=l,n.anisotropy=8,n};return eD={art:y(t,!0),wear:y(n,!1)}}var nD=2048,rD=3072,iD=`Bahnschrift, "Avenir Next Condensed", sans-serif-condensed, "DIN Alternate", "Arial Narrow", Arial, sans-serif`,aD={cloth:`#33322f`,panel:`#2a2927`,teal:`#2f625c`,white:`#7f7d75`,thread:`#403f3c`,glove:`#6d6d69`,palm:`#5b5a55`},oD=class{art;rel;sc=1;constructor(){let e=()=>{let e=document.createElement(`canvas`);return e.width=nD,e.height=rD,e.getContext(`2d`)};this.art=e(),this.rel=e(),this.rel.fillStyle=`rgb(128,128,128)`,this.rel.fillRect(0,0,nD,rD)}seam(e,t=[9],n=5,r=1){let i=this.sc,a=e=>{let t=Math.round(128+(e-128)*r);return`rgb(${t},${t},${t})`};n*=i;let o=(t,n)=>{t.beginPath(),e.forEach(([e,r],i)=>i?t.lineTo(e,r+n):t.moveTo(e,r+n)),t.stroke()},s=this.rel,c=this.art;s.lineJoin=c.lineJoin=`round`,s.setLineDash([]),c.setLineDash([]),s.globalAlpha=.55,s.strokeStyle=a(160),s.lineWidth=n*6,o(s,0),s.globalAlpha=1,s.strokeStyle=a(74),s.lineWidth=n,o(s,0),c.strokeStyle=`rgba(16,16,17,${.6*Math.sqrt(r)})`,c.lineWidth=n*.6,o(c,0),c.strokeStyle=`rgba(12,12,13,${.18*r})`,c.lineWidth=n*4,o(c,0);for(let e of t){let t=e*i;s.strokeStyle=a(96),s.lineWidth=5*i,o(s,t),c.setLineDash([11*i,5*i]),s.setLineDash([11*i,5*i]),c.strokeStyle=aD.thread,c.lineWidth=1.9*i,o(c,t),s.strokeStyle=a(160),s.lineWidth=3*i,o(s,t),c.setLineDash([]),s.setLineDash([])}}ribs(e,t,n,r,i,a=aD.panel){this.art.fillStyle=a,this.art.fillRect(e,t,n,r);for(let a=e;a<e+n;a+=i){let e=this.rel.createLinearGradient(a,0,a+i,0);e.addColorStop(0,`rgb(58,58,58)`),e.addColorStop(.28,`rgb(170,170,170)`),e.addColorStop(.72,`rgb(170,170,170)`),e.addColorStop(1,`rgb(58,58,58)`),this.rel.fillStyle=e,this.rel.fillRect(a,t,i,r),this.art.fillStyle=`rgba(0,0,0,.35)`,this.art.fillRect(a-1.5,t,3,r)}}text(e,t,n,r,i=0,a=aD.white,o=700,s=`0px`){for(let[c,l]of[[this.art,a],[this.rel,`rgb(186,186,186)`]])c.save(),c.translate(t,n),c.rotate(i),c.font=`${o} ${r}px ${iD}`,c.letterSpacing=s,c.textAlign=`center`,c.textBaseline=`middle`,c.fillStyle=l,c.fillText(e,0,0),c.restore()}},sD=null;function cD(){if(sD)return sD;let e=new oD,t=e.art,n=e=>(e+180)/360*1024;t.fillStyle=aD.cloth,t.fillRect(0,0,nD,1024);let r=n(0);t.fillStyle=aD.panel,t.fillRect(0,n(150),nD,1024-n(150)),t.fillRect(0,0,nD,n(-150)),e.ribs(870,r+44+40,260,250,22),e.ribs(870,r-44-290,260,250,22);for(let t of[r-44-28,r+44+28])e.seam([[0,t],[nD,t]],[t<r?-10:10],3.4,.42);for(let t of[866,1134])e.seam([[t,r+44+38],[t,r+44+292]],[]),e.seam([[t,r-44-292],[t,r-44-38]],[]);e.seam([[0,n(150)],[nD,n(150)]],[9],3.4,.42),e.seam([[0,n(-150)],[nD,n(-150)]],[-9],3.4,.42);for(let n of[t,e.rel])n.save(),n.translate(0,r*2),n.scale(1,-1);for(let n of[r-84,r+250]){e.text(`CAPELINE`,452,n,44,Math.PI/2,aD.teal,700,`1px`),t.fillStyle=aD.teal,t.fillRect(480,n-80,5,100);for(let e=0;e<260;e++){let r=Math.sin(e*12.9898+n)*43758.5453,i=Math.sin(e*78.233+n)*24634.6345;t.fillStyle=aD.cloth,t.globalAlpha=.75,t.beginPath(),t.ellipse(452+(r-Math.floor(r)-.4)*110,n+(i-Math.floor(i)-.5)*330,1.5+5*(i*3-Math.floor(i*3)),1.2+2.6*(r*3-Math.floor(r*3)),0,0,Math.PI*2),t.fill(),t.globalAlpha=1}}t.restore(),e.rel.restore();let i=e=>(e+.3)/.6*1024,a=e=>1024+(.95-e)/.6*1024;e.sc=.46,t.fillStyle=aD.cloth,t.fillRect(0,1024,1024,1024),t.fillStyle=aD.panel,t.fillRect(i(-.105),a(.72),i(.105)-i(-.105),1024),e.seam([[i(-.3),a(.845)],[i(-.15),a(.8)],[i(0),a(.785)],[i(.15),a(.8)],[i(.3),a(.845)]],[-9,9]),e.seam([[i(-.105),a(.79)],[i(-.105),a(.35)]],[9]),e.seam([[i(.105),a(.79)],[i(.105),a(.35)]],[9]),e.text(`CAPELINE`,i(0),a(.748),62,0,aD.white,700,`6px`);let o=e=>1024+(e+.145)/.275*1024;for(let[n,r]of[[1,70],[2,145]]){let i=e=>n*1024+((e+180)%360+360)%360/360*1024;if(t.fillStyle=aD.glove,t.fillRect(1024,n*1024,1024,1024),t.fillStyle=aD.palm,t.fillRect(1024,n*1024,o(.02)-1024,i(-108)-n*1024),t.fillStyle=`#5a5a57`,t.fillRect(o(.03),n*1024,1024,1024),t.save(),t.beginPath(),t.rect(1024,n*1024,1024,1024),t.clip(),e.rel.save(),e.rel.beginPath(),e.rel.rect(1024,n*1024,1024,1024),e.rel.clip(),n===2)for(let n of[t,e.rel])n.translate(0,i(r)*2),n.scale(1,-1);e.text(`CAPELINE`,o(.088),i(n===1?r-66:r+14),36,-Math.PI/2,`#c4c3bb`,700,`1px`);let a=(e,a)=>{t.fillStyle=e,t.beginPath(),a.forEach(([e,a])=>t.lineTo(o(-.052+e*1.35),i(n===1?r-34:r+30)+a*1.35)),t.closePath(),t.fill()};a(`#b08f38`,[[.016,62],[.021,62],[.006,8],[.001,8]]),a(`#cfcdc4`,[[.01,50],[-.004,0],[-.004,-34],[.004,-8]]),a(`#cfcdc4`,[[.012,22],[.006,-40],[.013,-58],[.019,-6]]),t.restore(),e.rel.restore();for(let r of[.03,.104]){let i=o(r);e.rel.fillStyle=`rgb(48,48,48)`,e.rel.fillRect(i-2,n*1024,4,1024),t.fillStyle=`rgba(10,10,10,.55)`,t.fillRect(i-2,n*1024,4,1024)}}let s=t.getImageData(0,0,nD,rD),c=s.data,u=7,d=()=>(u=u*1664525+0x3c6ef35f>>>0)/4294967296,f=Array.from({length:4096},d),p=(e,t)=>{let n=Math.floor(e),r=Math.floor(t),i=e-n,a=t-r,o=(e,t)=>f[(t+64)%64*64+(e+64)%64];return(o(n,r)*(1-i)+o(n+1,r)*i)*(1-a)+(o(n,r+1)*(1-i)+o(n+1,r+1)*i)*a};for(let e=0;e<rD;e++)for(let t=0;t<nD;t++){let n=p(t/61,e/61),r=p(t/17+7,e/17),i=p(t/4.1,e/4.1+3),a=e>=1024&&t>=1024,o=.82+.2*n+.12*r+.06*(d()-.5),s=(e*nD+t)*4,l=a?Math.max(0,n*.6+r*.6-.55)*(.55+.9*Math.max(0,1-(t-1024)/620))*(.6+.5*i):Math.max(0,n*.7+r*.5-.66)*(.35+.75*i)*.55,u=a?[44,39,33]:[66,60,51];for(let e=0;e<3;e++)c[s+e]=c[s+e]*o*(1-l)+u[e]*l}t.putImageData(s,0,0);let m=(e,t)=>{let n=new cu(e.canvas);return t&&(n.colorSpace=yt),n.wrapS=n.wrapT=l,n.anisotropy=8,n};return sD={art:m(t,!0),relief:m(e.rel,!1)}}function lD(e,t){let n=e.onBeforeCompile,r=cD();e.onBeforeCompile=(i,a)=>{n.call(e,i,a),i.uniforms.patArt={value:r.art},i.uniforms.patRel={value:r.relief},i.vertexShader=i.vertexShader.replace(`#include <common>`,`#include <common>
attribute vec2 uv1; attribute vec2 uv2; attribute vec2 uv3; varying vec4 vPatA; varying vec2 vPatB;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vPatA = vec4(uv1, uv2); vPatB = vec2(normal.z < 0. ? -uv3.x : uv3.x, uv3.y);`),i.fragmentShader=i.fragmentShader.replace(`#include <common>`,`#include <common>
varying vec4 vPatA; varying vec2 vPatB; uniform sampler2D patArt, patRel; vec2 patUv, patDx, patDy; float patOn;
void patSetup(){
  float th = fract(atan(vPatA.w, vPatA.z)/6.2831853 + .5); patOn = step(-5., vPatA.y);
  vec2 sleeve = vec2(clamp(vPatA.x, .002, .998), 1. - clamp(th, .002, .998)/3.), body = vec2(.5*clamp((vPatB.x + .3)/.6, .004, .996), 1. - (1. + clamp((.95 - vPatB.y)/.6, .004, .996))/3.);
  patUv = ${t?`vec2(.5 + .5*clamp((vPatA.x + .145)/.275, .004, .996), 1. - ((vPatA.y > 0. ? 2. : 1.) + clamp(th, .002, .998))/3.)`:`vPatA.y > .010 ? sleeve : body`};
  patDx = dFdx(patUv); patDy = dFdy(patUv); if (max(length(patDx), length(patDy)) > .06) { patDx = patDy = vec2(0.); }
}`).replace(`#include <color_fragment>`,`#include <color_fragment>
patSetup(); { vec3 pc = textureGrad(patArt, patUv, patDx, patDy).rgb; diffuseColor.rgb = mix(diffuseColor.rgb, pc, patOn); ${t?``:`float hw = abs(vPatA.y - .010)/max(fwidth(vPatA.y), 1e-6)*length(fwidth(vViewPosition.xy)); diffuseColor.rgb *= 1. - (.40*smoothstep(.0016, .0004, hw) + .10*smoothstep(.008, .0, hw))*patOn;`} }`).replace(`#include <normal_fragment_maps>`,`#include <normal_fragment_maps>
{ float h0 = textureGrad(patRel, patUv, patDx, patDy).r; vec2 dh = vec2(textureGrad(patRel, patUv + patDx, patDx, patDy).r - h0, textureGrad(patRel, patUv + patDy, patDx, patDy).r - h0)*.0032*patOn;
  vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1)*(gl_FrontFacing ? 1. : -1.);
  vec3 nn = abs(det)*normal - sign(det)*(dh.x*r1 + dh.y*r2); float ll = dot(nn, nn); if (ll > 1e-30) normal = nn/sqrt(ll); }`)}}var Q=(e,t,n)=>new q().setRGB(e,t,n,bt);function uD(e){let t=e.onBeforeCompile;e.onBeforeCompile=(n,r)=>{t.call(e,n,r),n.vertexShader=n.vertexShader.replace(`#include <common>`,`#include <common>
#ifdef USE_VAO
attribute vec4 color;
varying float vAO;
#endif`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
#ifdef USE_VAO
vAO = color.r;
#endif`),n.fragmentShader=n.fragmentShader.replace(`#include <common>`,`#include <common>
#ifdef USE_VAO
varying float vAO;
#endif`).replace(`#include <aomap_fragment>`,`#include <aomap_fragment>
      #ifdef USE_VAO
        float aoV = clamp(vAO,0.,1.);
        reflectedLight.indirectDiffuse *= aoV;
        float aoS = clamp(pow(saturate(dot(geometryNormal, geometryViewDir)) + aoV, exp2(-16.*material.roughness-1.)) - 1. + aoV, 0., 1.);
        reflectedLight.indirectSpecular *= aoS;
        #ifdef USE_CLEARCOAT
          clearcoatSpecularIndirect *= smoothstep(0., .7, aoV);
        #endif
      #endif`)}}var dD={value:null};async function fD(e){if(dD.value)return;let t=new xc(new Uint16Array(await(await fetch(e)).arrayBuffer()),1024,512,M,w);t.magFilter=m,t.minFilter=g,t.generateMipmaps=!0,t.needsUpdate=!0,dD.value=t}function pD(e){let t=e.onBeforeCompile;e.onBeforeCompile=(n,r)=>{t.call(e,n,r),n.uniforms.surfN=dD,n.vertexShader=n.vertexShader.replace(`#include <common>`,`#include <common>
attribute vec2 uv1;
centroid varying vec3 vSurf;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vSurf = vec3(uv, uv1.x);`),n.fragmentShader=n.fragmentShader.replace(`#include <common>`,`#include <common>
centroid varying vec3 vSurf;
uniform sampler2D surfN;
uniform mat3 normalMatrix;`).replace(`#include <normal_fragment_begin>`,`#include <normal_fragment_begin>
{ vec2 sz = vec2(1024., 512.); vec3 on = texture2D(surfN, (vec2(vSurf.x, abs(vSurf.y)) * (sz - 1.) + .5) / sz).xyz;
  on.x *= vSurf.y < 0. ? -1. : 1.; on *= gl_FrontFacing ? 1. : -1.;
  if (vSurf.z > .001) { normal = normalize(mix(normal, normalize(normalMatrix * on), vSurf.z)); nonPerturbedNormal = normal; } }`)}}function mD(e){let t=e.onBeforeCompile,n=e.customProgramCacheKey;e.customProgramCacheKey=()=>n()+`투명층`,e.onBeforeCompile=(n,r)=>{t.call(e,n,r),n.uniforms.roundMap=b5.map,n.uniforms.roundOn=b5.on,n.vertexShader=n.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vRound;`).replace(`#include <project_vertex>`,`#include <project_vertex>
vRound = (modelMatrix*vec4(transformed, 1.)).xyz;`),n.fragmentShader=n.fragmentShader.replace(`#include <common>`,`#include <common>
varying vec3 vRound; uniform samplerCube roundMap; uniform float roundOn;`).replace(`#include <lights_fragment_maps>`,`#include <lights_fragment_maps>
#ifdef USE_CLEARCOAT
if (roundOn > .5) { vec3 rc = inverseTransformDirection(reflect(-geometryViewDir, geometryClearcoatNormal), viewMatrix), o = vRound - vec3(0., .95, 0.); float far = rc.y < -.004 ? min(max(vRound.y, .02)/-rc.y, 60.) : 60.; clearcoatRadiance = min(textureLod(roundMap, o + rc*far, max(material.clearcoatRoughness - .052, 0.)*9.).rgb*2.1, vec3(24.)); radiance *= .62/(1. + 1.1*max(dot(radiance, vec3(.3,.59,.11)) - .30, 0.)); } reflectedLight.directSpecular *= .40;
#endif`)}}function hD(e){let t=e.onBeforeCompile;e.side=2,e.shadowSide=0,e.onBeforeCompile=(n,r)=>{t.call(e,n,r),n.fragmentShader=n.fragmentShader.replace(`#include <opaque_fragment>`,`#include <opaque_fragment>
if (!gl_FrontFacing) gl_FragColor = vec4(vec3(.0025), 1.);`)}}var gD=512,_D=(e,t,n)=>{let r=Math.imul(e,374761393)^Math.imul(t,668265263)^Math.imul(n,0x7fffffff);return(((r=Math.imul(r^r>>>13,0x4bf19f61))^r>>>16)>>>0)/4294967296},$=(e,t,n,r)=>{let i=e*n,a=t*n,o=Math.floor(i),s=Math.floor(a),c=i-o,l=a-s,u=c*c*(3-2*c),d=l*l*(3-2*l),f=e=>(e%n+n)%n;return(_D(f(o),f(s),r)*(1-u)+_D(f(o+1),f(s),r)*u)*(1-d)+(_D(f(o),f(s+1),r)*(1-u)+_D(f(o+1),f(s+1),r)*u)*d},vD=(e,t,n,r)=>{let i=e*n,a=t*n,o=Math.floor(i),s=Math.floor(a),c=9,l=9,u=e=>(e%n+n)%n;for(let e=-1;e<2;e++)for(let t=-1;t<2;t++){let n=Math.hypot(o+e+.15+.7*_D(u(o+e),u(s+t),r)-i,s+t+.15+.7*_D(u(o+e),u(s+t),r+9)-a);n<c?(l=c,c=n):n<l&&(l=n)}return Math.min(1,(l-c)*2.6)},yD={leather:{size:.085,bump:.55,rough:.22,tone:.2,h:(e,t)=>.62*Math.sqrt(vD(e,t,46,1))+.2*vD(e,t,90,2)+.5*$(e,t,7,3)},accent:{size:.085,bump:.5,rough:.2,tone:.18,h:(e,t)=>.62*Math.sqrt(vD(e,t,46,4))+.2*vD(e,t,90,5)+.5*$(e,t,7,6)},alcantara:{size:.07,bump:.5,rough:.05,tone:.55,h:(e,t)=>.55*$(e,t,130,7)+.45*$(e,t,64,8)+.8*$(e,t,9,9)},plastic_black:{size:.06,bump:.34,rough:.14,tone:.1,h:(e,t)=>.6*vD(e,t,60,10)+.35*$(e,t,110,11)},liner:{size:.07,bump:.6,rough:0,tone:.6,h:(e,t)=>$(e,t,150,12)+.5*$(e,t,40,13)},dash:{size:.11,bump:.3,rough:.2,tone:.3,h:(e,t)=>.75*Math.sqrt(vD(e,t,58,30))+.3*$(e,t,120,31)+.5*$(e,t,8,32)},suede:{size:.06,bump:.6,rough:.06,tone:.5,h:(e,t)=>.6*$(e,t,140,33)+.5*$(e,t,60,34)+.7*$(e,t,8,35)},glove:{size:.07,bump:.62,rough:.1,tone:.34,h:(e,t)=>.5*$(e,t,120,36)+.45*vD(e,t,54,37)+.9*$(e,t,9,38)},suit:{size:.04,bump:.34,rough:.06,tone:.45,h:(e,t)=>{let n=e*64,r=t*64,i=(Math.floor(n)+Math.floor(r))%2;return .9*Math.sin(Math.PI*(i?n%1:r%1))+.3*$(e,t,40,39)}},belt:{size:.04,bump:.9,rough:.08,tone:.5,h:(e,t)=>.8*Math.abs(Math.sin(Math.PI*(e*24+.5*Math.abs(t*24%2-1))))+.3*$(e,t,90,40)},steel:{size:.08,bump:.3,rough:.22,tone:.22,h:(e,t)=>.5*$(e,t,60,46)+.3*$(e,t,130,47)+.7*$(e,t,9,48)},alu:{size:.06,bump:.25,rough:.3,tone:.3,h:(e,t)=>.6*$(e,t,110,49)+.6*$(e,t,14,50)},foam:{size:.04,bump:.9,rough:.05,tone:.5,h:(e,t)=>vD(e,t,40,51)},wstrap:{size:.04,bump:.9,rough:.08,tone:.5,h:(e,t)=>.8*Math.abs(Math.sin(Math.PI*(e*24+.5*Math.abs(t*24%2-1))))+.3*$(e,t,90,52)},roof:{size:.06,bump:.22,rough:.12,tone:.14,h:(e,t)=>.6*$(e,t,90,71)+.5*$(e,t,30,72)},plate:{size:.05,bump:.7,rough:.16,tone:.16,h:(e,t)=>1-Math.abs(2*$(e,t,44,41)-1)+.4*$(e,t,100,42)},rubber:{size:.06,bump:.3,rough:.1,tone:.15,h:(e,t)=>.6*$(e,t,120,43)+.4*$(e,t,14,44)},tire:{size:.075,bump:.22,rough:.1,tone:.16,h:(e,t)=>.5*$(e,t,120,14)+.7*$(e,t,12,15)}},bD=new Map;function xD(e){let t=bD.get(e);if(t)return t;let n=yD[e],r=new Float32Array(gD*gD),i=new Uint8Array(gD*gD*4),a=9,o=-9;for(let e=0;e<gD;e++)for(let t=0;t<gD;t++){let i=n.h(t/gD,e/gD);r[e*gD+t]=i,a=Math.min(a,i),o=Math.max(o,i)}let s=(e,t)=>r[(t+gD)%gD*gD+(e+gD)%gD];for(let e=0;e<gD;e++)for(let t=0;t<gD;t++){let r=(e*gD+t)*4,c=(s(t-1,e)-s(t+1,e))*n.bump*2.2,l=(s(t,e-1)-s(t,e+1))*n.bump*2.2,u=1/Math.hypot(c,l,1);i[r]=127.5+127.5*c*u,i[r+1]=127.5+127.5*l*u,i[r+2]=255*(s(t,e)-a)/(o-a),i[r+3]=255*(.6*$(t/gD,e/gD,5,20)+.4*$(t/gD,e/gD,17,21))}return t=new xc(i,gD,gD),t.wrapS=t.wrapT=c,t.generateMipmaps=!0,t.minFilter=g,t.magFilter=m,t.anisotropy=8,t.needsUpdate=!0,bD.set(e,t),t}function SD(e,t){let n=e.onBeforeCompile,r=yD[t];e.onBeforeCompile=(i,a)=>{n.call(e,i,a),i.uniforms.grain={value:xD(t)},i.uniforms.grainK={value:new U(1/r.size,r.rough,r.tone)},i.vertexShader=i.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vGP; varying vec3 vGN;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vGP = position; vGN = normal;`);let o=i.fragmentShader.includes(`uniform mat3 normalMatrix;`)?``:`uniform mat3 normalMatrix;`;i.fragmentShader=i.fragmentShader.replace(`#include <common>`,`#include <common>
varying vec3 vGP; varying vec3 vGN; uniform sampler2D grain; uniform vec3 grainK; ${o}`).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
vec3 gw = pow(abs(normalize(vGN)), vec3(4.)); gw /= gw.x + gw.y + gw.z; vec3 gp = vGP * grainK.x;
vec4 gx = texture2D(grain, gp.zy), gy = texture2D(grain, gp.xz), gz = texture2D(grain, gp.xy);
{ vec4 gs = gx*gw.x + gy*gw.y + gz*gw.z; float wear = texture2D(grain, gp.xz*.13 + gp.y*.11).a - .5;
  roughnessFactor = clamp(roughnessFactor + (.5 - gs.b)*grainK.y + wear*grainK.y*.9, .05, 1.); diffuseColor.rgb *= 1. + (gs.b - .55)*grainK.z*1.6 + wear*grainK.z*.8; }`).replace(`#include <normal_fragment_maps>`,`#include <normal_fragment_maps>
{ vec3 b = vec3(0., (gx.g*2.-1.), (gx.r*2.-1.))*gw.x + vec3((gy.r*2.-1.), 0., (gy.g*2.-1.))*gw.y + vec3((gz.r*2.-1.), (gz.g*2.-1.), 0.)*gw.z;
  normal = normalize(normal + normalMatrix * b); }`)}}function CD(e){let t=e.onBeforeCompile;e.onBeforeCompile=(n,r)=>{t.call(e,n,r),n.vertexShader=n.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vObjP; varying vec3 vObjN;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vObjP = position; vObjN = normal;`),n.fragmentShader=n.fragmentShader.replace(`#include <common>`,`#include <common>
varying vec3 vObjP; varying vec3 vObjN;
vec2 weave(vec2 p){ p *= 520.; vec2 c = floor(p), f = fract(p) - .5; float over = step(mod(c.x + c.y, 4.), 1.5);
  float h = over > .5 ? 1. - 2.2*f.x*f.x : 1. - 2.2*f.y*f.y; return vec2(over, h); }`).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
{ vec3 an = abs(vObjN); vec2 q = an.y > an.x && an.y > an.z ? vObjP.xz : (an.x > an.z ? vObjP.zy : vObjP.xy);
  q = mat2(.7071,-.7071,.7071,.7071) * q; float fw = fwidth(q.x*520.) + fwidth(q.y*520.); vec2 w = weave(q); float k = 1. - smoothstep(.35, 1.1, fw);
  diffuseColor.rgb *= mix(1.0, mix(.55, 1.55, w.x) * w.y, k); roughnessFactor = mix(roughnessFactor, mix(.55, .30, w.x), k); }`)}}function wD(e){let t=e.onBeforeCompile;e.onBeforeCompile=(n,r)=>{t.call(e,n,r),n.fragmentShader=n.fragmentShader.replace(`#include <opaque_fragment>`,`outgoingLight *= mix(1., .10, smoothstep(.10, .45, length(fwidth(normalize(vNormal)))));
#include <opaque_fragment>`)}}function TD(e){let t=e.onBeforeCompile;e.onBeforeCompile=(n,r)=>{t.call(e,n,r),n.fragmentShader=n.fragmentShader.replace(`#include <opaque_fragment>`,`
      vec3 spec = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
      float sa = clamp(max(spec.r, max(spec.g, spec.b)), 0., 1.);
      #ifdef USE_VAO
        sa *= smoothstep(0.,.7,vAO);
      #endif
      diffuseColor.a = diffuseColor.a + (1. - diffuseColor.a) * sa;
      #include <opaque_fragment>`)}}var ED={paint:{color:Q(.004,.098,.06),metalness:.62,roughness:.4,clearcoat:1,clearcoatRoughness:0},paint2:{color:Q(.4,.39,.36),metalness:.1,roughness:.45,clearcoat:1,clearcoatRoughness:0},carbon:{color:Q(.05,.051,.054),metalness:.25,roughness:.42,clearcoat:1,clearcoatRoughness:.05},plastic_black:{color:Q(.085,.085,.089),roughness:.52},gloss_black:{color:Q(.012,.012,.014),roughness:.1,ior:2.1},rubber:{color:Q(.01,.01,.01),roughness:.85},liner:{color:Q(.02,.02,.021),roughness:.95,envMapIntensity:.7},grille:{color:Q(.17,.172,.178),metalness:.8,roughness:.34},glass:{color:Q(.008,.011,.012),roughness:.02,transparent:!0,opacity:.22,specularIntensity:1,ior:1.52},glass_frit:{color:Q(.008,.008,.009),roughness:.05,ior:1.9},tire:{color:Q(.055,.055,.057),roughness:.86},tire_mark:{color:Q(.017,.017,.018),roughness:.5},rim:{color:Q(.8,.81,.83),metalness:1,roughness:.3},rim_dark:{color:Q(.03,.031,.034),metalness:.6,roughness:.34},disc:{color:Q(.3,.3,.31),metalness:1,roughness:.34},caliper:{color:Q(.62,.2,.045),metalness:.25,roughness:.34,clearcoat:.8},ext_red:{color:Q(.4,.016,.012),roughness:.36},btn_red:{color:Q(.4,.02,.016),roughness:.48},btn_blue:{color:Q(.024,.07,.23),roughness:.48},metal:{color:Q(.5,.5,.52),metalness:1,roughness:.25},chrome:{color:Q(.76,.77,.78),metalness:1,roughness:.055},alloy:{color:Q(.5,.505,.51),metalness:1,roughness:.36},band:{color:Q(.62,.4,.02),roughness:.8},metal_dark:{color:Q(.07,.07,.075),metalness:.9,roughness:.42},exhaust:{color:Q(.34,.31,.29),metalness:1,roughness:.28},soot:{color:Q(.016,.015,.014),roughness:.94,envMapIntensity:.35},reflector:{color:Q(.74,.77,.8),metalness:1,roughness:.035},lens_clear:{color:Q(.55,.58,.6),roughness:.01,transparent:!0,opacity:.06,ior:1.5},lens_red:{color:Q(.16,.002,.002),roughness:.03,transparent:!0,opacity:.55,ior:1.5},led_white:{color:Q(.9,.92,.95),roughness:.3,emissive:Q(1,.97,.93),emissiveIntensity:2.2},led_guide:{color:Q(.62,.64,.66),roughness:.22,emissive:Q(.92,.95,1),emissiveIntensity:.34,ior:1.6},led_tail:{color:Q(.5,.01,.008),roughness:.3,emissive:Q(1,.004,.002),emissiveIntensity:.55},led_brake:{color:Q(.4,.008,.006),roughness:.3,emissive:Q(1,.004,.002),emissiveIntensity:.1},led_amber:{color:Q(.7,.26,.02),roughness:.3},leather:{color:Q(.062,.055,.05),roughness:.5,envMapIntensity:1.9},alcantara:{color:Q(.05,.05,.054),roughness:.95,envMapIntensity:2.2},accent:{color:Q(.034,.035,.037),roughness:.52,envMapIntensity:1.2},screen:{color:Q(.01,.02,.03),roughness:.15,emissive:Q(.05,.16,.22),emissiveIntensity:1}},eO={dash:{color:Q(.021,.022,.026),roughness:.78,specularIntensity:.7,ior:1.4},suede:{color:Q(.03,.029,.029),roughness:.86},tape:{color:Q(.62,.36,.03),roughness:.62},alloy_black:{color:Q(.05,.051,.054),metalness:.75,roughness:.4},plate:{color:Q(.036,.037,.039),metalness:.1,roughness:.56},cage:{color:Q(.02,.021,.023),metalness:.1,roughness:.3},cable:{color:Q(.5,.47,.4),roughness:.42},btn:{color:Q(.065,.066,.068),roughness:.62},btn_red:{color:Q(.52,.018,.014),roughness:.34},btn_blue:{color:Q(.03,.09,.3),roughness:.36},led_g:{color:Q(.2,.5,.05),roughness:.3,emissive:Q(.3,1,.05),emissiveIntensity:1.6},led_off:{color:Q(.05,.02,.02),roughness:.2},label:{color:Q(.55,.54,.5),roughness:.7},display:{color:Q(.004,.004,.005),roughness:.12},glove:{color:Q(.205,.2,.188),roughness:.86,ior:1.33,specularIntensity:.7},suit:{color:Q(.05,.051,.053),roughness:.92,ior:1.3,specularIntensity:.55},belt:{color:Q(.15,.014,.012),roughness:.72,ior:1.35,specularIntensity:.7},helmet:{color:Q(.56,.55,.51),roughness:.32,clearcoat:1,clearcoatRoughness:.05},visor:{color:Q(.006,.0065,.008),roughness:.1,ior:1.5},gloss_black:{color:Q(.0055,.0055,.006),roughness:.17,ior:1.46},thread:{color:Q(.5,.49,.45),roughness:.8},piping:{color:Q(.06,.062,.065),roughness:.8},gold:{color:Q(.62,.33,.07),metalness:1,roughness:.34},edge:{color:Q(.24,.24,.25),metalness:.9,roughness:.42},steel:{color:Q(.034,.035,.037),roughness:.46},alu:{color:Q(.3,.305,.31),metalness:1,roughness:.5},ext_red:{color:Q(.4,.016,.012),roughness:.28},wire_r:{color:Q(.3,.02,.015),roughness:.5},wire_y:{color:Q(.42,.28,.03),roughness:.5},foam:{color:Q(.018,.018,.019),roughness:.92},wstrap:{color:Q(.045,.046,.05),roughness:.88},led_a:{color:Q(.5,.2,.02),roughness:.3,emissive:Q(1,.22,.02),emissiveIntensity:1.4},collar:{color:Q(.03,.031,.034),roughness:.32},plastic_black:{color:Q(.0125,.0128,.0135),roughness:.62},peak:{color:Q(.02,.02,.022),roughness:.62},roof:{color:Q(.05,.051,.054),roughness:.5}},tO={inv:{value:new K}};function nO(e,t=!1,n=!1){let r=e.onBeforeCompile;e.onBeforeCompile=(i,a)=>{r.call(e,i,a),i.uniforms.cabInv=tO.inv,i.vertexShader=i.vertexShader.replace(`#include <common>`,`#include <common>
attribute vec4 color;
varying vec3 vBake; varying vec3 vCab; uniform mat4 cabInv;`).replace(`#include <project_vertex>`,`#include <project_vertex>
vBake = color.rgb; vCab = (cabInv * modelMatrix * vec4(transformed, 1.)).xyz;`),i.fragmentShader=i.fragmentShader.replace(`#include <common>`,`#include <common>
varying vec3 vBake; varying vec3 vCab; uniform mat4 cabInv;
float inBox(float v, float a, float b, float w){ return smoothstep(a - w, a + w, v) * (1. - smoothstep(b - w, b + w, v)); }
/** 실내의 점 vCab 에서 r 쪽을 보면 창밖이 보이는 정도. x 왼쪽, y 위, z 앞 */
float window(vec3 r, float rough){
  float soft = .012 + rough*.30, o = 0.;
  vec3 n = vec3(0., .963, .268), p0 = vec3(0., .875, 1.005); float d = dot(r, n);
  if (d > .001) { float t = dot(p0 - vCab, n)/d; vec3 h = vCab + r*t; if (t > 0.) { float s = (1.005 - h.z)/1.005, w = soft*(.4 + t); o = inBox(s, 0., 1., w*1.2)*inBox(h.x, -mix(.66, .47, clamp(s,0.,1.)), mix(.66, .47, clamp(s,0.,1.)), w); } }
  if (abs(r.x) > .001) { float t = (sign(r.x)*.68 - vCab.x)/r.x; vec3 h = vCab + r*t; if (t > 0.) { float w = soft*(.4 + t); o = max(o, inBox(h.z, -.50, .74, w)*inBox(h.y, .815, 1.065 - .28*max(h.z - .1, 0.), w*.7)); } }
${n?`  o = max(o, smoothstep(-.02, .22 + rough*.3, r.y + (vCab.y - .60)*1.4));      // 위가 트여 있다
`:``}  return o;
}`).replace(`#include <lights_fragment_maps>`,`#include <lights_fragment_maps>
{ vec3 E = vBake*vBake*4.; ${t?`E = E*2.4 + .006;`:``}${t&&n?` float out_ = smoothstep(.54, .68, vCab.y); E = max(E, getIBLIrradiance(nonPerturbedNormal)*out_*.27);`:``} E *= pow(max(dot(E, vec3(.333)), .004), -.20);                  // 어두운 곳을 눈이 적응한 만큼만 살짝 들어 올린다. 더 올리면 그늘이 회색으로 뜬다
  mat3 toCab = mat3(cabInv); const vec3 L = vec3(.3, .59, .11);
  float seen = ${t?`mix(.72, 1., smoothstep(0., .22, dot(E, L)))`:`smoothstep(0., .22, dot(E, L))`};                 // 빛이 안 드는 구석은 창도 안 비친다
  float det = clamp(dot(getIBLIrradiance(geometryNormal), L)/max(dot(getIBLIrradiance(nonPerturbedNormal), L), 1e-3), .5, 1.8);
  irradiance = PI*E*det;
  vec3 rr = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix); radiance = mix(E*.55, radiance, seen*window(normalize(toCab*rr), material.roughness));
  #if NUM_DIR_LIGHTS > 0
    float ray = window(normalize(toCab*inverseTransformDirection(directionalLights[0].direction, viewMatrix)), .03)*.55;${t&&n?` ray = mix(ray, 1., out_);`:``} reflectedLight.directDiffuse *= ray; reflectedLight.directSpecular *= ray*.7;      // 볕은 유리창을 지나온 몫만 닿는다
    #ifdef USE_CLEARCOAT
      clearcoatSpecularDirect *= ray;
    #endif
  #endif
  #ifdef USE_CLEARCOAT
    vec3 rc = inverseTransformDirection(reflect(-geometryViewDir, geometryClearcoatNormal), viewMatrix); clearcoatRadiance = mix(E*.4, clearcoatRadiance, seen*window(normalize(toCab*rc), material.clearcoatRoughness));
  #endif
}`)}}var rO={off:{value:new U}};function iO(e,t){let n=e.onBeforeCompile;e.onBeforeCompile=(r,i)=>{n.call(e,r,i),r.uniforms.poseOff=rO.off;let a=`poseOff * uv.x * clamp((position.y - .30)/.52, 0., 1.15)`;r.vertexShader=r.vertexShader.replace(`#include <common>`,`#include <common>
uniform vec3 poseOff;`),t?function(e,t){Object.assign(e.uniforms,rE),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
uniform vec3 armS0[2], armE0[2], armS[2], armE[2], armU[2], armF[2], armSlide[2]; uniform vec4 armQu[2], armQf[2]; uniform vec2 armTw[2]; vec3 armP; float armLift; ${oE}`).replace(`#include <beginnormal_vertex>`,`#include <beginnormal_vertex>
{ int i = position.x < .36 ? 0 : 1; float u = uv1.x, on = smoothstep(.02, .25, u)*smoothstep(-.014, .020, uv1.y), k = smoothstep(.41, .59, u), a = armTw[i].x*smoothstep(.03, .42, u), b = armTw[i].y*smoothstep(.52, .80, u); vec3 p = position + ${t}; p += armSlide[i]*smoothstep(.17, .03, distance(position, armS0[i]))*step(-5., uv1.y);
  vec3 up = armS[i] + armR(armU[i], a, armQ(armQu[i], position - armS0[i])), lo = armE[i] + armR(armF[i], b, armQ(armQf[i], position - armE0[i])); armP = mix(p, mix(up, lo, k), on);
  vec3 n = mix(armR(armU[i], a, armQ(armQu[i], objectNormal)), armR(armF[i], b, armQ(armQf[i], objectNormal)), k); objectNormal = normalize(mix(objectNormal, n, on)); armLift = on*(1. - smoothstep(.70, .76, u))*smoothstep(.05, .22, length(armQu[i].xyz)); }`).replace(`vBake = color.rgb;`,`vBake = mix(color.rgb, max(color.rgb, vec3(.355, .350, .345)*(.45 + .55*smoothstep(-.40, .30, objectNormal.y))), armLift);`).replace(`#include <project_vertex>`,`transformed = armP;
#include <project_vertex>`)}(r,a):r.vertexShader=r.vertexShader.replace(`#include <project_vertex>`,`transformed += ${a};
#include <project_vertex>`)}}function aO(e){let t=e.onBeforeCompile,n=tD();e.onBeforeCompile=(r,i)=>{t.call(e,r,i),r.uniforms.livArt={value:n.art},r.uniforms.livWear={value:n.wear},r.vertexShader=r.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vLiv;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vLiv = position - vec3(-.018, .105, .022);`),r.fragmentShader=r.fragmentShader.replace(`#include <common>`,`#include <common>
varying vec3 vLiv; uniform sampler2D livArt, livWear; vec2 livUv, livDx, livDy; vec3 livW;`).replace(`#include <color_fragment>`,`#include <color_fragment>
{ vec3 q = normalize(vLiv), qx = dFdx(q), qy = dFdy(q); float r2 = max(q.x*q.x + q.z*q.z, 1e-4), rr = sqrt(r2); livUv = vec2(.5 + atan(q.x, q.z)/6.2831853, .5 + asin(clamp(q.y, -1., 1.))/3.14159265);
  livDx = vec2((q.z*qx.x - q.x*qx.z)/r2/6.2831853, qx.y/rr/3.14159265); livDy = vec2((q.z*qy.x - q.x*qy.z)/r2/6.2831853, qy.y/rr/3.14159265);
  diffuseColor.rgb = textureGrad(livArt, livUv, livDx, livDy).rgb; livW = textureGrad(livWear, livUv, livDx, livDy).rgb; }`).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
roughnessFactor = mix(.34 + .4*livW.g, .82, livW.r);`).replace(`#include <normal_fragment_maps>`,`#include <normal_fragment_maps>
{ float h0 = livW.b; vec2 dh = vec2(textureGrad(livWear, livUv + livDx, livDx, livDy).b - h0, textureGrad(livWear, livUv + livDy, livDx, livDy).b - h0)*.0030;
  vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1)*(gl_FrontFacing ? 1. : -1.);
  vec3 nn = abs(det)*normal - sign(det)*(dh.x*r1 + dh.y*r2); float ll = dot(nn, nn); if (ll > 1e-30) normal = nn/sqrt(ll); }`).replace(`#include <lights_physical_fragment>`,`#include <lights_physical_fragment>
material.clearcoat *= 1. - livW.r; material.clearcoatRoughness = clamp(material.clearcoatRoughness + livW.g*.42, 0., 1.);`)}}var oO=[.3,.295,.285],sO=[.16,.158,.15],cO={dash:{dust:.3,scratch:.3,grime:.5},plate:{dust:.7,scratch:.9,chip:.9,bare:oO,metal:.9,grime:.9,mud:.6},cage:{dust:.7,scratch:.9,chip:.5,bare:oO,metal:.85,grime:.7,mud:.7},roof:{dust:0,scratch:.4,chip:.3,bare:sO,grime:.8},steel:{dust:.8,scratch:1,chip:.8,bare:oO,metal:.8,grime:.8,mud:1},alloy_black:{dust:.3,scratch:.8,chip:1,bare:oO,metal:1,grime:.7},plastic_black:{dust:.8,scratch:.7,chip:.45,bare:sO,grime:.8,mud:.7},btn:{dust:.5,scratch:.3,chip:.6,bare:sO,grime:1},btn_red:{dust:.4,scratch:.4,chip:.5,bare:[.44,.1,.08],grime:.9},btn_blue:{chip:.5,bare:[.14,.19,.34],grime:.8},alu:{dust:.9,scratch:1,grime:1.3,mud:1.5},metal:{dust:.3,scratch:.7,grime:1},metal_dark:{dust:.6,scratch:.6,chip:.5,bare:oO,metal:1,grime:.8,mud:.8},rubber:{dust:1,scratch:.3,grime:.5,mud:.9},visor:{dust:.45,scratch:.8,grime:1},gloss_black:{dust:.12,scratch:.8,chip:.2,bare:sO,grime:.6},suede:{dust:.25,grime:.9},foam:{dust:.9,grime:.5,mud:.5},label:{scratch:1,grime:1},belt:{dust:.7,grime:1},wstrap:{dust:.6,grime:.7},collar:{dust:.6,scratch:.6,grime:.6},cable:{dust:.4,grime:1},carbon:{dust:.5,scratch:.7,grime:.5,mud:.8},ext_red:{dust:.8,scratch:.6,chip:.6,bare:sO,grime:.8,mud:.7},gold:{grime:.8,scratch:.6},tape:{grime:1.2,dust:.3},edge:{grime:.8,scratch:.6},leather:{dust:.6,grime:.8,mud:.6},alcantara:{dust:.5,grime:.6,mud:.6}},lO=null;function uO(){if(lO)return lO;let e=1024,t=document.createElement(`canvas`);t.width=t.height=e;let n=t.getContext(`2d`);n.fillStyle=`#000`,n.fillRect(0,0,e,e),n.lineCap=`round`;let r=77,i=()=>(r=Math.imul(r,1664525)+0x3c6ef35f>>>0)/4294967296,a=(t,r,i,a,o,s,c)=>{n.strokeStyle=`rgba(255,255,255,${s})`,n.lineWidth=c;for(let s of[-1024,0,e])for(let c of[-1024,0,e])n.beginPath(),n.moveTo(t+s,r+c),n.quadraticCurveTo(t+s+i/2-a*o,r+c+a/2+i*o,t+s+i,r+c+a),n.stroke()};for(let t=0;t<420;t++){let t=i()*6.28,n=i(),r=24+260*n*n*n;a(i()*e,i()*e,Math.cos(t)*r,Math.sin(t)*r,(i()-.5)*.3,.1+.45*i()*i(),.8+1*i())}for(let t=0;t<16;t++){let t=i()*6.28,n=i()*e,r=i()*e,o=60+140*i();for(let e=0;e<7;e++)a(n+(i()-.5)*26,r+(i()-.5)*26,Math.cos(t)*o,Math.sin(t)*o,.05,.35+.5*i(),1+1.6*i())}let o=n.getImageData(0,0,e,e).data,s=new Uint8Array(e*e*4);for(let t=0;t<e;t++)for(let n=0;n<e;n++){let r=(t*e+n)*4,a=n/e,c=t/e,l=$(a,c,6,61),u=$(a,c,19,62),d=$(a,c,70,63),f=i();s[r]=o[r],s[r+1]=255*Math.min(1,Math.max(0,(l*.55+u*.35+d*.2-.36)*1.9)),s[r+2]=255*Math.min(1,.3*d+.34*$(a,c,230,64)+.3*u+(f>.985?.6*i():0)),s[r+3]=255*$(a,c,34,65)}let l=new xc(s,e,e);return l.wrapS=l.wrapT=c,l.generateMipmaps=!0,l.minFilter=g,l.magFilter=m,l.anisotropy=8,l.needsUpdate=!0,lO=l}function dO(e,t){let n=e.onBeforeCompile,r=e=>(e??0).toFixed(3);e.onBeforeCompile=(i,a)=>{n.call(e,i,a),i.uniforms.wearMap={value:uO()},i.vertexShader=i.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vWP; varying vec3 vWN; varying vec3 vWU;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vWP = position; vWN = normal; vWU = mat3(cabInv)*mat3(modelMatrix)*normal;`),i.fragmentShader=i.fragmentShader.replace(`#include <common>`,`#include <common>
varying vec3 vWP; varying vec3 vWN; varying vec3 vWU; uniform sampler2D wearMap;`).replace(`#include <metalnessmap_fragment>`,`#include <metalnessmap_fragment>
{ vec3 ww = pow(abs(normalize(vWN)), vec3(5.)); ww /= ww.x + ww.y + ww.z; vec3 q = vWP*4.6 + .37; vec4 t = texture2D(wearMap, q.zy)*ww.x + texture2D(wearMap, q.xz)*ww.y + texture2D(wearMap, q.xy)*ww.z;
  vec3 q2 = vWP*1.13 + .11; vec4 big = texture2D(wearMap, q2.zy)*ww.x + texture2D(wearMap, q2.xz)*ww.y + texture2D(wearMap, q2.xy)*ww.z; float up = normalize(vWU).y;
  float sc = t.r*${r(t.scratch)}; diffuseColor.rgb += (vec3(.10,.098,.092) - diffuseColor.rgb*.25)*sc*.55; roughnessFactor = mix(roughnessFactor, .72, sc*.5);
  float gr = smoothstep(.30, .85, t.g*.55 + big.g*.55)*${r(t.grime)}; diffuseColor.rgb *= 1. - .30*gr; roughnessFactor = clamp(roughnessFactor + (big.g - .45)*.38*${r(t.grime)} - gr*.06, .04, 1.);
  ${t.chip?`{ vec3 n = normalize(vNormal), nx = dFdx(n), ny = dFdy(n), px = dFdx(vViewPosition), py = dFdy(vViewPosition); float cv = -(dot(nx, px) + dot(ny, py))/max(dot(px, px) + dot(py, py), 1e-10);
    float e = smoothstep(90., 420., cv)*${r(t.chip)}, c = smoothstep(.60, .72, t.a*.75 + big.a*.35 + e*.42 - .10)*max(e, .0) + smoothstep(.94, .97, t.a)*smoothstep(.62, .78, big.a)*.7*${r(t.chip)}; c = clamp(c, 0., 1.);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${(t.bare??sO).map(e=>e.toFixed(3)).join(`,`)})*(.6 + .6*t.b), c); metalnessFactor = mix(metalnessFactor, ${r(t.metal)}, c); roughnessFactor = mix(roughnessFactor, .46, c); }`:``}
  float du = (.18 + .82*smoothstep(.15, .95, up))*(.42 + .58*smoothstep(.16, .85, big.g*.65 + t.b*.62))*(.62 + .55*t.b)*.80*${r(t.dust)}*step(-.4, up);
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.098,.080,.058), vec3(.150,.138,.118), smoothstep(.22, .60, vCab.y)), clamp(du*.50, 0., .8)); roughnessFactor = mix(roughnessFactor, .95, clamp(du*.9, 0., 1.)); metalnessFactor *= 1. - clamp(du*.6, 0., 1.);
  float mu = smoothstep(.0, .35, .56 - vCab.y + (big.g - .5)*.35)*(.30 + .70*smoothstep(.30, .74, big.g*.5 + t.a*.35 + .18*smoothstep(.45, .2, vCab.y)))*${r(t.mud)};
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.085,.062,.040)*(.6 + .8*t.b), mu*.88); roughnessFactor = mix(roughnessFactor, .9, mu); metalnessFactor *= 1. - mu; }`)}}var fO=null;function pO(){if(fO)return fO;let e=1024,t=new Float32Array(e*e),n=new Float32Array(e*e),r=9176,i=()=>(r=Math.imul(r,1664525)+0x3c6ef35f>>>0)/4294967296,a=(t,n,r,a,o,s)=>{let c=i()*6.28,l=i()*6.28,u=a>3?.03+.08*i():.04,d=Math.ceil(a*(1+o)*1.35)+1,f=Math.ceil(a*1.35)+1,p=Math.floor(n),m=Math.floor(r),h=n-p,g=r-m;for(let n=-f;n<=f;n++)for(let r=-f;r<=d;r++){let i=r-h,d=n-g,f=i>0?i/(a*(1+o)):i/a,_=d/(a*(i>0?1-.5*Math.min(1,f)*Math.min(1,o):1)),v=Math.atan2(_,f),y=Math.hypot(f,_)/(1+u*Math.sin(3*v+c)+u*.7*Math.sin(5*v+l)+u*.4*Math.sin(9*v+c*2));if(y>=1)continue;let b=s*(1-y*y)**.3,x=(m+n&1023)*e+(p+r&1023);b>t[x]&&(t[x]=b)}};for(let n=0;n<3400;n++){let n=i(),r=1.1+3.4*n*n*n+11*n**22,o=i()*e,s=i()*e,c=1.9*i()*i(),l=.12+.88*i();if(a(t,o,s,r,c,l),r>7)for(let e=0;e<5+r*.7;e++){let e=(i()-.5)*2.2,n=r*(1.2+2.6*i());a(t,o+Math.cos(e)*n*(1+c*.6),s+Math.sin(e)*n,.8+r*.16*i()*i(),i()*.9,l*(.75+.25*i()))}}for(let t=0;t<15e3;t++)a(n,i()*e,i()*e,.75+1.5*i()*i(),i()*.7,.1+.9*i());let o=new Uint8Array(e*e*4);for(let r=0;r<e;r++)for(let i=0;i<e;i++){let a=r*e+i,s=i/e,c=r/e;o[a*4]=255*Math.min(1,t[a]),o[a*4+1]=255*Math.min(1,n[a]),o[a*4+2]=255*($(s,c,23,71)*.45+$(s,c,61,72)*.33+$(s,c,170,73)*.22),o[a*4+3]=255*($(s,c,5,74)*.6+$(s,c,13,75)*.4)}let s=new xc(o,e,e);return s.wrapS=s.wrapT=c,s.generateMipmaps=!0,s.minFilter=g,s.magFilter=m,s.anisotropy=8,s.needsUpdate=!0,fO=s}var mO=`
vec3 mudAt(vec2 g, float amt, float foot){ vec4 a = texture2D(mudMap, g*2.3), b = texture2D(mudMap, g*1.07 + vec2(.31, .17)), e = texture2D(mudMap, g*4.7 + vec2(.63, .41)); float k = clamp(amt*mix(.55, 1.32, smoothstep(.30, .70, b.a*.6 + a.a*.4)), 0., 1.), w = .42 + min(.4, foot*70.), far = smoothstep(.0022, .0075, foot);
  // 잔 방울이 대부분이고 저마다 짙기가 다르다. 굵은 자국은 많이 튄 곳에만
  float c1 = smoothstep(1. - k*1.12, 1. - k*1.12 + w, a.r)*.94, c2 = smoothstep(1.13 - k*.74, 1.13 - k*.74 + .30, b.r)*(.55 + .6*a.b), c3 = max(smoothstep(.98 - k*1.50, .98 - k*1.50 + w, a.g)*.90, smoothstep(.98 - k*1.42, .98 - k*1.42 + w, e.g)*.80), ck = smoothstep(.74, 1.16, k + (a.b - .5)*1.0 + (b.b - .5)*.8);
  float c = 1. - (1. - c1)*(1. - c2)*(1. - c3)*(1. - ck*.92); return vec3(mix(c, smoothstep(.28, .98, k)*.87, far), max(max(c1*a.r*.6, c2*b.r*1.2), ck*(.4 + a.b))*(1. - far), ck); }`,hO={id:``,front:.8,rear:-1.88,tail:-2.2,tyre:.344,port:[.128,.402,-2.1905,.0398],arch:!0,soil:1,pane:-.2},gO=e=>({...e??hO,pane:99}),_O=e=>(e<0?`-`:``)+Math.abs(e).toFixed(4),vO={paint:{film:.22,spray:.8},paint2:{film:.22,spray:.8},gloss_black:{film:.12,spray:.75},carbon:{film:.15,spray:.85},plastic_black:{film:.35,spray:.85},grille:{film:.4,spray:.6},glass_frit:{film:.06,spray:.4},liner:{film:.3,spray:1},rim:{film:.6,spray:.95,wheel:`rim`},tire:{film:.7,spray:.9,wheel:`tire`},tire_mark:{film:.16,spray:.45,wheel:`tire`},caliper:{film:.6,spray:.8,wheel:`rim`},ext_red:{film:.45,spray:.6,wheel:`rim`},btn_red:{film:.5,spray:.5},btn_blue:{film:.5,spray:.5},disc:{film:0,spray:.2,wheel:`rim`},exhaust:{film:.5,spray:.62},chrome:{film:.26,spray:.7},alloy:{film:.45,spray:.85},band:{film:.5,spray:.7,wheel:`tire`}};function yO(e,t,n){let r=e.onBeforeCompile;e.onBeforeCompile=(i,a)=>{r.call(e,i,a),i.uniforms.road4=yw,i.uniforms.wearMap={value:uO()},i.uniforms.mudMap={value:pO()},i.vertexShader=i.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vRP; varying vec3 vRN;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vRP = position; vRN = normal;`),i.fragmentShader=i.fragmentShader.replace(`#include <common>`,`#include <common>
varying vec3 vRP; varying vec3 vRN; uniform sampler2D wearMap, mudMap; uniform vec4 road4; float roadDirt = 0., roadH = 0.;`+mO).replace(`#include <metalnessmap_fragment>`,`#include <metalnessmap_fragment>
{ vec3 ww = pow(abs(normalize(vRN)), vec3(5.)); ww /= ww.x + ww.y + ww.z; vec3 q = vRP*3.1 + .37, q2 = vRP*.83 + .11; vec4 t = texture2D(wearMap, q.zy)*ww.x + texture2D(wearMap, q.xz)*ww.y + texture2D(wearMap, q.xy)*ww.z, big = texture2D(wearMap, q2.zy)*ww.x + texture2D(wearMap, q2.xz)*ww.y + texture2D(wearMap, q2.xy)*ww.z;
  ${t.wheel?`float rr = length(vRP.yz); vec4 pol = ${t.wheel===`rim`?`t`:`texture2D(wearMap, vec2(atan(vRP.y, vRP.z)*.955, rr*2.3))`};
  float foot = max(length(dFdx(vRP)), length(dFdy(vRP))); vec3 md = ${t.wheel===`rim`?`mudAt(vec2(-vRP.y, vRP.z) + .13, .40 + .22*smoothstep(.12, .25, rr), foot)`:`vec3(0.)`};
  float f = ${t.wheel===`rim`?`(.42 + .62*pol.b)*(.35 + .75*smoothstep(.10, .27, rr))*(.75 + .6*big.g)`:`(.40 + .75*pol.b)*(.7 + .5*pol.g)`}*${t.film.toFixed(3)}, s = ${t.wheel===`rim`?`md.x`:`smoothstep(.34, 1.05, pol.g*.6 + t.b*.55)*.36`}*${t.spray.toFixed(3)}; ${n.soil===1?``:`f *= ${_O(Math.sqrt(n.soil))}; s *= ${_O(Math.sqrt(n.soil))}; `}vec3 dc = ${t.wheel===`rim`?`mix(vec3(.052,.041,.031), vec3(.140,.104,.066), clamp(md.x*1.3, 0., 1.))*(.8 + .4*t.b)`:`vec3(.120,.110,.094)`}; roadH = md.y*s;`:`float up = normalize(vRN).y; vec2 df = vec2(vRP.y - .30, vRP.z - (${_O(n.front)})), dr = vec2(vRP.y - .30, vRP.z - (${_O(n.rear)}));      // 앞바퀴 뒤, 뒷바퀴 뒤
  float low = smoothstep(.44, .13, vRP.y + (big.g - .5)*.12), sp = max(exp(-dot(df*vec2(2.7, 1.9), df*vec2(2.7, 1.9))), exp(-dot(dr*vec2(2.3, 2.8), dr*vec2(2.3, 2.8)))), tail = smoothstep(${_O(n.tail+.25)}, ${_O(n.tail)}, vRP.z)*smoothstep(.98, .30, vRP.y);
  float amt = clamp(low*.50 + sp*.52*smoothstep(1.0, .30, vRP.y) + tail*.40, 0., 1.)${n.soil===1?``:`*${_O(n.soil)}`}, foot = max(length(dFdx(vRP)), length(dFdy(vRP)));
  #ifdef USE_VAO
  amt *= smoothstep(.03, .16, vAO);
  #endif
  // 옆면은 뒤로 비스듬히 올라가며 튀고, 앞뒤 면은 아래로 처진다
  vec3 md = vec3(0.); if (ww.x > .2) md = max(md, smoothstep(.2, .5, ww.x)*mudAt(vec2(-vRP.z, vRP.y + .22*vRP.z), amt, foot)); if (ww.z > .2) md = max(md, smoothstep(.2, .5, ww.z)*mudAt(vec2(-vRP.y, vRP.x + .4), amt, foot)); if (ww.y > .2) md = max(md, smoothstep(.2, .5, ww.y)*mudAt(vec2(-vRP.z + .2, vRP.x), amt, foot));
  // 빗물이 흘러내리며 씻긴 줄. 선 면에만 있고 아래로 갈수록 흐려진다
  float hx = ww.x > ww.z ? vRP.z : vRP.x, run = texture2D(wearMap, vec2(hx*5.3 + .02*sin(vRP.y*19. + hx*7.), vRP.y*.42)).g*.6 + texture2D(wearMap, vec2(hx*13.1, vRP.y*.7 + .3)).b*.4; run = mix(1., .40 + 1.15*smoothstep(.28, .70, run), clamp(ww.x + ww.z, 0., 1.)*.85);
  float haze = smoothstep(.02, .74, amt)*(.52 + .42*big.g)*(.80 + .4*t.b)*run, f = (.30 + .55*max(up, 0.) + .35*low)*(.70 + .22*big.g)*(.62 + .45*t.b)*${t.film.toFixed(3)}, s = (1. - (1. - haze)*(1. - md.x*.93))*mix(${t.spray.toFixed(3)}, 1.02, clamp(md.z*1.1 + md.y*.5, 0., 1.)*md.x);
  // 누운 면: 내려앉은 먼지와 빗방울이 마르며 남긴 얼룩. 젖으면 안 보인다
  float lie = smoothstep(.42, .86, up)*(1. - .85*road4.x), rr_ = texture2D(mudMap, vRP.xz*1.15 + .2).g, ring = smoothstep(.16, .42, rr_)*(1. - .55*smoothstep(.55, .95, rr_)), dust = texture2D(mudMap, vRP.xz*.71 + .4).a*.65 + big.g*.5; f += lie*(.075 + .20*smoothstep(.35, .85, dust) + .52*ring*smoothstep(.28, .60, texture2D(mudMap, vRP.zx*1.3).a))*${(t.film*4.2).toFixed(3)};${n.soil===1?``:` f *= ${_O(n.soil)};`}
  vec3 dc = mix(mix(vec3(.196,.146,.088), vec3(.215,.190,.150), lie), mix(vec3(.176,.127,.073), vec3(.086,.060,.035), clamp(md.z*.8 + md.y*.45, 0., 1.)), md.x)*(.82 + .36*t.b); roadH = md.y*s;`}
  roadDirt = clamp(f*.55 + s, 0., .95); diffuseColor.rgb = mix(diffuseColor.rgb, dc, roadDirt); roughnessFactor = mix(roughnessFactor, .86 - .34*road4.x, clamp(roadDirt*1.25, 0., 1.)); metalnessFactor *= 1. - clamp(roadDirt*1.1, 0., 1.); }`).replace(`#include <normal_fragment_maps>`,`#include <normal_fragment_maps>
{ vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1)*(gl_FrontFacing ? 1. : -1.); vec2 dh = clamp(vec2(dFdx(roadH), dFdy(roadH)), -.6, .6)*.0011;
  vec3 nn = abs(det)*normal - sign(det)*(dh.x*r1 + dh.y*r2); float ll = dot(nn, nn); if (ll > 1e-30) normal = nn/sqrt(ll); }`).replace(`#include <lights_physical_fragment>`,`#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
material.clearcoat *= 1. - clamp(roadDirt*1.35, 0., 1.); material.clearcoatRoughness = clamp(material.clearcoatRoughness + roadDirt*.5, 0., 1.);
#endif`)}}function bO(e,t){let n=e.onBeforeCompile;e.onBeforeCompile=(r,i)=>{n.call(e,r,i),r.vertexShader=r.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vSp;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vSp = position;`),r.fragmentShader=r.fragmentShader.replace(`#include <common>`,`#include <common>
varying vec3 vSp;`).replace(`#include <metalnessmap_fragment>`,`#include <metalnessmap_fragment>
{ float a = vSp.z*31. + vSp.x*27., w = .5*sin(a) + .3*sin(a*2.37 + 1.3) + .2*sin(a*5.1 + vSp.y*9.), s = smoothstep(.76, .16, vSp.y + w*.085)*(.80 + .20*w)*(.62 + .38*smoothstep(${_O(t.tail+1)}, ${_O(t.tail+.1)}, vSp.z)); ${t.soil===1?``:`s *= ${_O(t.soil)}; `}diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.165, .123, .075), s*.66); roughnessFactor = mix(roughnessFactor, .75, s); metalnessFactor *= 1. - s; }`)}}var xO=`
vec2 rh(vec2 p){ vec3 q = fract(p.xyx*vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz)*q.zy); }
vec3 bead(vec2 p, float cell, float some, float foot){ float see = 1. - smoothstep(.16, .42, foot/cell); if (see <= 0.) return vec3(0.); vec2 g = p/cell, i = floor(g), f = g - i; vec2 k = rh(i), e = rh(i + 41.7); float r = (.16 + .30*k.x*k.x)*step(e.x, some); vec2 o = f - .5 - (e.yx - .5)*(1. - 2.*r)*.8; o.x *= 1. + .25*(k.y - .5); o += (k.yx - .5)*.10*sin(o.yx*13.); float d = length(o)/max(r, 1e-3); if (r <= 0. || d > 1.) return vec3(0.); return vec3(o/r*sqrt(d), smoothstep(1., .80, d))*see; }
vec3 runs(vec2 p, float cell, float t, float some, float foot){ float see = 1. - smoothstep(.14, .36, foot/cell); if (see <= 0.) return vec3(0.); float c = floor(p.x/cell); vec2 k = rh(vec2(c, 3.1)); p.x += .16*cell*sin(p.y*41. + k.x*40.) + .10*cell*sin(p.y*97. + k.y*17.); float x = fract(p.x/cell) - .5, L = .30 + .35*k.x, y = p.y/L + t*(.05 + .16*k.y*k.y) + k.x*7., i = floor(y), q = fract(y); vec2 e = rh(vec2(c, i)); if (e.x > some) return vec3(0.); x += (e.y - .5)*.4; float w = .13 + .10*e.y, hy = (q - .16)*L/cell, d = length(vec2(x, hy*(hy > 0. ? .55 : 1.)))/w; vec3 a = vec3(0.); if (d < 1.) a = vec3(x/w, hy/w*.6, 1.)*vec3(sqrt(d), sqrt(d), smoothstep(1., .8, d)); else if (q > .16) { float tw = w*.55*(1. - smoothstep(.16, .9, q)), u = x/max(tw, 1e-3); if (abs(u) < 1.) a = vec3(u*.45, 0., .45*(1. - u*u)); } return a*see; }`;function SO(e,t){let n=e.onBeforeCompile,[r,i,a,o]=t.port;e.onBeforeCompile=(t,s)=>{n.call(e,t,s),t.fragmentShader=t.fragmentShader.replace(`#include <color_fragment>`,`#include <color_fragment>
{ vec2 hc = vec2(abs(vRP.x) - ${_O(r)}, vRP.y - ${_O(i)}); float hr_ = length(hc), hd = vRP.z - (${_O(a)}); if (hr_ < ${_O(o*1.407)} && hd < .17) { hd += .006*sin(atan(hc.y, hc.x)*3. + 1.) + .004*sin(atan(hc.y, hc.x)*7.);
  vec3 h = mix(vec3(.150, .180, .270), vec3(.225, .165, .225), smoothstep(.006, .026, hd)); h = mix(h, vec3(.370, .260, .150), smoothstep(.022, .050, hd)); h = mix(h, diffuseColor.rgb*.9, smoothstep(.052, .110, hd));
  diffuseColor.rgb = hr_ < ${_O(o)} ? mix(h, vec3(.020, .018, .016), smoothstep(-.002, .034, hd)) : h; if (hr_ < ${_O(o)}) heatK = .12; } }`).replace(`#include <common>`,`#include <common>
float heatK = 1.;`).replace(`roadDirt = clamp(f*.55 + s, 0., .95);`,`roadDirt = clamp(f*.55 + s, 0., .95)*heatK; roadH *= heatK;`)}}function CO(e,t){let n=e.onBeforeCompile,r=e.name===`glass`;e.onBeforeCompile=(i,a)=>{n.call(e,i,a),i.uniforms.sky4=yw,i.uniforms.rainT=i5.time,i.vertexShader.includes(`varying vec3 vRP`)||(i.vertexShader=i.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vRP; varying vec3 vRN;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vRP = position; vRN = normal;`),i.fragmentShader=i.fragmentShader.replace(`#include <common>`,`#include <common>
varying vec3 vRP; varying vec3 vRN; float roadDirt = 0.;`)),i.fragmentShader.includes(`uniform mat3 normalMatrix`)||(i.fragmentShader=i.fragmentShader.replace(`#include <common>`,`#include <common>
uniform mat3 normalMatrix;`)),i.fragmentShader=i.fragmentShader.replace(`#include <common>`,`#include <common>
uniform vec4 sky4; uniform float rainT; vec3 rainB = vec3(0.); vec3 rainV = vec3(0.); float rainW = 0.;`+xO).replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
rainW = smoothstep(.25, .95, sky4.x)*(1. - .55*sky4.z)*(1. - .8*smoothstep(.15, .6, roadDirt)); ${r?`if (vRP.z > ${_O(t.pane)} && abs(vRN.x) < .75 && dot(vViewPosition, vViewPosition) < 49.) rainW = 0.;          // 가까이서 보는 앞유리의 방울은 하나하나 계산한다(car/raindrops.ts)
`:``}if (rainW > .02 && ${r?`true`:`gl_FrontFacing`}) {
  vec3 rn = normalize(vRN), aw = abs(rn); float foot = max(length(dFdx(vRP)), length(dFdy(vRP))), up = rn.y, flat_ = smoothstep(.30, .75, up), stand = smoothstep(.80, .45, up)*step(-.35, up); vec3 T, B; vec2 p;
  if (aw.y > aw.x && aw.y > aw.z) { p = vRP.xz; T = vec3(1., 0., 0.); B = vec3(0., 0., 1.); } else if (aw.x > aw.z) { p = vec2(vRP.z, vRP.y); T = vec3(0., 0., 1.); B = vec3(0., 1., 0.); } else { p = vec2(vRP.x, vRP.y); T = vec3(1., 0., 0.); B = vec3(0., 1., 0.); }
  float lump = .35 + .65*smoothstep(.30, .70, n2r(p*9.)); vec3 b = bead(p, .0135, .42*rainW*lump, foot); vec3 b2 = bead(p + 3.7, .0074, .62*rainW*lump, foot), b3 = bead(p*1.03 + 9.1, .0042, .60*rainW, foot); b = b.z > 0. ? b : b2.z > 0. ? b2*.9 : b3*.8; b *= mix(.75, 1., flat_);
  if (stand > 0.) { vec2 s = vec2(p.x + p.y*.30*step(aw.z, aw.x), p.y); vec3 u = runs(s, .026, rainT*(.4 + .6*sky4.y), .55*rainW, foot); u = u.z > 0. ? u : runs(s + 5.3, .015, rainT*(.3 + .5*sky4.y), .5*rainW, foot); if (u.z > 0.) b = mix(b, u, stand); }
  float mid = smoothstep(.0020, .0055, foot); if (mid > 0. && b.z < .05) {                                   // 멀리서는 작은 방울이 한 점보다 작다. 뭉친 큰 방울과 굵은 물줄기가 보인다
    vec3 w = bead(p*.97 + 21.3, .030, .58*rainW*lump, foot), w2 = bead(p*1.04 + 5.9, .056, .46*rainW, foot); w = w.z > 0. ? w : w2*.85;
    if (stand > 0.) { vec2 s = vec2(p.x + p.y*.30*step(aw.z, aw.x), p.y); vec3 u = runs(s + 8.1, .062, rainT*(.4 + .6*sky4.y), .80*rainW, foot); u = u.z > 0. ? u : runs(s + 2.9, .036, rainT*(.3 + .5*sky4.y), .62*rainW, foot); if (u.z > 0.) w = mix(w, u, stand); }
    b = w*mid; }
  rainB = b; rainV = normalMatrix*(T*b.x + B*b.y)*${e.name===`reflector`?`.26`:e.name===`chrome`?`.62`:`1.`}; roughnessFactor = mix(roughnessFactor, .06, b.z*.9); normal = normalize(normal + rainV*.55); }`).replace(`#include <clearcoat_normal_fragment_maps>`,`#include <clearcoat_normal_fragment_maps>
#ifdef USE_CLEARCOAT
clearcoatNormal = normalize(clearcoatNormal + rainV*.95);
#endif`).replace(`#include <opaque_fragment>`,`{ float rim = dot(rainB.xy, rainB.xy); vec3 dn = normalize(rainV + 1e-5); outgoingLight *= 1. - .42*rainB.z*smoothstep(.35, 1., rim); outgoingLight += rainB.z*smoothstep(.10, .85, rim)*max(0., -dot(dn, upVr()))*vec3(.115, .125, .130)*wxr();${r?` diffuseColor.a = max(diffuseColor.a, rainB.z*(.08 + .42*smoothstep(.15, 1., rim)));`:``} }
#include <opaque_fragment>`).replace(`vec2 rh(vec2 p)`,`uniform vec4 wxR; uniform float upR[3]; vec3 upVr(){ return vec3(upR[0], upR[1], upR[2]); } float wxr(){ return wxR.y; }
float hr(vec2 p){ p = fract(p*vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y)*p.y*91.7); } float n2r(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(hr(i), hr(i + vec2(1, 0)), f.x), mix(hr(i + vec2(0, 1)), hr(i + vec2(1, 1)), f.x), f.y); }
vec2 rh(vec2 p)`).replace(`#include <lights_physical_fragment>`,`#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
material.clearcoatRoughness = mix(material.clearcoatRoughness, .015, rainW*(1. - smoothstep(.1, .4, roadDirt))); material.clearcoat = max(material.clearcoat, rainB.z);
#endif`),i.uniforms.wxR={value:i5.wx},i.uniforms.upR={value:i5.upV}}}function wO(e,t){let n=e.onBeforeCompile,r=.074*t.tyre/.344,i=`float sqR = length(position.yz), sqK = clamp((sqR - `+_O(t.tyre-r)+`)/`+_O(r)+`, 0., 1.), sqD = .0085*smoothstep(.78, 1., -(mat3(modelMatrix)*position).y/max(sqR, .01))*sign(position.x);`;e.onBeforeCompile=(r,a)=>{n.call(e,r,a),r.vertexShader=r.vertexShader.replace(`#include <beginnormal_vertex>`,`#include <beginnormal_vertex>
${i} objectNormal.yz -= position.yz/max(sqR, .01)*sqD*42.5*cos(3.1416*sqK)*abs(normal.x); objectNormal = normalize(objectNormal);`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
transformed.x += sqD*sin(3.1416*sqK); vArch = smoothstep(.05, .75, (mat3(modelMatrix)*position).y/max(sqR, .01))*smoothstep(`+_O(t.tyre-.022)+`, `+_O(t.tyre-.006)+`, sqR);`).replace(`#include <common>`,`#include <common>
varying float vArch;`),r.fragmentShader=r.fragmentShader.replace(`#include <common>`,`#include <common>
varying float vArch;`).replace(`#include <opaque_fragment>`,(t.arch?`outgoingLight *= 1. - .82*vArch;`:``)+`
#include <opaque_fragment>`)}}var TO=new Set([`carbon`,`gloss_black`,`plastic_black`,`helmet`,`visor`,`paint`,`alloy`]),EO=new Set([`glass`,`paint`,`paint2`,`gloss_black`,`carbon`,`plastic_black`,`glass_frit`,`lens_clear`,`lens_red`,`reflector`,`chrome`,`alloy`]),ek=new Set([`paint`,`paint2`,`carbon`,`caliper`,`helmet`]);function tk(e={}){let t=new Map,n=e.dims??hO;for(let[r,i]of Object.entries(e.cockpit?{...ED,...eO}:ED)){let a=ek.has(r)&&!e.simple,{clearcoat:o,clearcoatRoughness:s,ior:c,specularIntensity:l,...u}=i,d=a||!e.simple&&c?new hp(i):new mp(u);d.name=r,d.customProgramCacheKey=()=>r+n.id+(n.pane===99?`w`:``)+(e.simple?e.dirty?`d`:`s`:``)+(e.cockpit?`c`:``)+(e.open?`o`:``)+JSON.stringify(d.defines??{}),r===`paint`&&e.paint&&d.color.copy(e.paint),r===`paint2`&&e.paint2&&d.color.copy(e.paint2),r===`carbon`&&n.id===`mono`&&(d.color.setRGB(.014,.0145,.016),d.metalness=.05),e.simple&&ek.has(r)&&(d.roughness=.2),d.transparent?(d.depthWrite=!1,uD(d),TD(d)):e.cockpit?(nO(d,r===`helmet`||r===`visor`||r===`gloss_black`,e.open),d.envMapIntensity=1):uD(d),X.rich&&a&&!e.cockpit&&mD(d),r===`carbon`&&CD(d),[`paint`,`paint2`,`gloss_black`,`carbon`,`plastic_black`,`glass`,`glass_frit`,`lens_clear`,`lens_red`].includes(r)&&!e.cockpit&&pD(d),[`gloss_black`,`glass`,`glass_frit`].includes(r)&&!e.cockpit&&wD(d),!e.simple&&yD[r]&&SD(d,r),(!e.simple||e.dirty)&&!e.cockpit&&vO[r]?yO(d,vO[r],n):e.cockpit||r!==`paint`&&r!==`paint2`||bO(d,n),r===`exhaust`&&!e.simple&&!e.cockpit&&SO(d,n),!e.simple&&(e.cockpit?e.open&&TO.has(r):EO.has(r))&&CO(d,n),!r.startsWith(`tire`)&&r!==`band`||e.simple||e.cockpit||wO(d,n),!e.twoSided&&!e.cockpit&&[`paint`,`paint2`,`gloss_black`,`carbon`].includes(r)&&hD(d),(r===`glass_frit`||r===`rubber`||r===`liner`||r===`plastic_black`||r===`steel`||e.twoSided&&!d.transparent)&&(d.side=2),r===`helmet`&&e.cockpit&&aO(d),e.cockpit&&cO[r]&&dO(d,cO[r]),e.cockpit&&(r===`suit`||r===`glove`)&&lD(d,r===`glove`),e.cockpit&&[`suit`,`belt`,`metal`,`metal_dark`,`piping`,`collar`].includes(r)&&iO(d,r===`suit`),e.cockpit&&r===`glove`&&sE(d);let f=d.onBeforeCompile;d.onBeforeCompile=(e,t)=>{f.call(d,e,t),CC(e)},t.set(r,d)}return t}function nk(e,t){e.traverse(e=>{if(!(e instanceof sc))return;let n=n=>{let r=t.get(n.name.replace(/\.\d+$/,``));return r?(e.geometry.getAttribute(`color`)&&(r.defines={...r.defines??{},USE_VAO:``}),r):(console.warn(`알 수 없는 재질`,n.name),n)};e.material=Array.isArray(e.material)?e.material.map(n):n(e.material),e.renderOrder=(Array.isArray(e.material)?e.material[0]:e.material).transparent?2:0})}var rk=class{hz;damp;max;x=0;v=0;constructor(e,t,n){this.hz=e,this.damp=t,this.max=n}step(e,t){let n=this.hz*2*Math.PI;this.v+=(e-n*n*this.x-2*this.damp*n*this.v)*t,this.x+=this.v*t}get out(){return this.x/Math.hypot(1,this.x/this.max)}},ik=class{body=[new rk(4.4,.34,.04),new rk(2.2,.48,.045),new rk(3,.5,.04)];head=[new rk(2.3,.42,.24),new rk(1.9,.46,.22)];cam=[new rk(3.4,.3,.03),new rk(7.6,.2,.03),new rk(2.9,.34,.03),new rk(7,.22,.03),new rk(5.2,.25,.03),new rk(14,.22,.02),new rk(13,.22,.02)];hands=new rk(7,.35,.1);rest=0;look=0;t=0;slowU=0;slowL=0;update(e,t,n,r,i=0,a=0){this.rest+=Math.min(e,.1);let o=1/240,s=this.body,c=this.cam;for(;this.rest>=o;){this.rest-=o,this.t+=o;let e=s.map(e=>e.v);s[0].step(-t*1.5,o),s[1].step(-n*1.25,o),s[2].step(-r*1.3,o);let[l,u,d]=s.map((t,n)=>(t.v-e[n])/o);this.head[0].step((t+l)*ak.nod-(r+d)*ak.nod*2,o),this.head[1].step((n+u)*ak.tilt,o),this.slowU+=(t-this.slowU)*o*25,this.slowL+=(n-this.slowL)*o*34;let f=t-this.slowU,p=n-this.slowL;c[0].step(-f*ak.p0,o),c[1].step(-f*ak.p1,o),c[5].step(-f*ak.p2,o),c[2].step((p+f*.25)*ak.y0,o),c[3].step((p+f*.35)*ak.y1,o),c[6].step((p+f*.35)*ak.y2,o),c[4].step(p*.1+f*.05,o),this.hands.step(i*26,o),this.look+=(a-this.look)*o/.32}}get torso(){return new U(this.body[1].out,this.body[0].out,this.body[2].out)}get nod(){return this.head[0].out}get tilt(){return this.head[1].out}get turn(){return this.look+.02*Math.sin(this.t*1.7)+.013*Math.sin(this.t*3.9+1)+.012*Math.sin(this.t*7.1)}get roll(){return this.cam[4].out}get pitch(){return this.cam[0].out+this.cam[1].out+this.cam[5].out}get yaw(){return this.cam[2].out+this.cam[3].out+this.cam[6].out}get wheelKick(){return this.hands.out+.016*Math.sin(this.t*5.3)+.011*Math.sin(this.t*8.9+2)+.02*Math.sin(this.t*2.3+1)}},ak={p0:1.65,p1:3.97,p2:14.2,y0:.2,y1:4,y2:9.9,nod:.75,tilt:1.8,slip:21},ok=new U(.36,.3,-.24),sk=new U(1,0,0),ck=Math.PI/180,lk=class{root;kit;motion=new ik;ctx;tex;last=``;wide=null;size;lean;wheel;head;headAt;wheelQ;hands;free(){this.tex.dispose(),this.wide?.tex.dispose()}constructor(e,t=null,n=null){this.root=e,this.kit=t,this.size=t?.display??[912,480],this.lean=(t?.seat.lean??0)*ck,t&&n&&this.sit(t,n);let r=tk({cockpit:!0,open:t?.pane===null});if(t?.id===`amp`){let e=r.get(`carbon`);e.color.setRGB(.016,.0165,.018),e.metalness=.04,e.roughness=.6,e.clearcoat=.22,e.clearcoatRoughness=.3}nk(e,r);let i=document.createElement(`canvas`);i.width=this.size[0],i.height=this.size[1],this.ctx=i.getContext(`2d`),this.tex=new cu(i),this.tex.colorSpace=yt,this.tex.anisotropy=8;let a=e.getObjectByName(`display`);a.material=new mp({color:328966,roughness:.14,emissive:0xffffff,emissiveMap:this.tex,emissiveIntensity:.85});let o=e.getObjectByName(`display2`);if(o){let e=document.createElement(`canvas`),t=new _a().setFromObject(o).getSize(new U),n=Math.hypot(t.y,t.z);e.width=X.plain?384:640,e.height=Math.round(e.width*n/Math.max(t.x,.01));let r=e.getContext(`2d`);r.fillStyle=`#0b0c0d`,r.fillRect(0,0,e.width,e.height);let i=new cu(e);i.colorSpace=yt,i.anisotropy=8,this.wide={cv:e,tex:i,wait:0},o.material=new mp({color:328966,roughness:.12,emissive:0xffffff,emissiveMap:i,emissiveIntensity:.6})}this.wheel=e.getObjectByName(`cockpit_wheel`),this.wheelQ=this.wheel.quaternion.clone();let s=tk({cockpit:!0}).get(`thread`);s.defines={...s.defines??{},USE_VAO:``},sE(s),this.hands=[`R`,`L`].map(t=>[e.getObjectByName(`hand_`+t),e.getObjectByName(`glove_trim_`+t)]);for(let[,e]of this.hands)e.material=s;this.head=e.getObjectByName(`driver_head`),this.headAt=this.head.position.clone(),e.traverse(e=>{e instanceof sc&&(e.castShadow=e.receiveShadow=!0,e.frustumCulled=!1)}),this.show({gear:`3`,speed:87,rpm:.62,lap:`1:24.6`,water:88})}sit(e,t){let n=e.seat,r=new wn().setFromAxisAngle(sk,-this.lean),i=new U().fromArray(n.move),a=new bi;a.name=`driver`;for(let e of[`driver_body`,`driver_trim`,`driver_head`]){let n=t.getObjectByName(e);n&&a.add(n)}a.quaternion.copy(r),a.position.copy(ok).applyQuaternion(r).negate().add(ok).add(i),this.root.add(a);let o=this.root.getObjectByName(`cockpit_wheel`),s=t.getObjectByName(`cockpit_wheel`);for(let e of[...s.children])/^(hand|glove)/.test(e.name)&&o.add(e);e.eye.head===!1&&(t=a.getObjectByName(`driver_head`),t.visible=!1),this.grip()}own(e){this.head.visible=!e&&this.kit?.eye.head!==!1}grip(){if(!this.kit){ST();return}let e=this.kit.seat,t=new wn().setFromAxisAngle(sk,this.lean);ST(new U().fromArray(e.hub).sub(ok).sub(new U().fromArray(e.move)).applyQuaternion(t).add(ok),e.tilt*ck+this.lean,e.rim,e.grip[0],e.grip[1])}show(e){let t=JSON.stringify(e);if(t===this.last)return;if(this.last=t,this.kit){bE(this.kit.id,this.ctx,this.size,e),this.tex.needsUpdate=!0;return}let n=this.ctx,r=`Bahnschrift, "Avenir Next Condensed", sans-serif-condensed, "DIN Alternate", "Arial Narrow", Arial, sans-serif`;n.fillStyle=`#050607`,n.fillRect(0,0,912,480),n.fillStyle=`#e9e9e4`,n.textBaseline=`alphabetic`,n.textAlign=`center`,n.font=`700 370px ${r}`,n.fillText(e.gear,190,335),n.textAlign=`right`,n.font=`700 170px ${r}`,n.fillText(String(Math.round(e.speed)),760,180),n.font=`400 48px ${r}`,n.fillStyle=`#a9aaa6`,n.fillText(`km/h`,884,180),n.fillStyle=`#5b5d5c`,n.fillRect(400,214,484,3),n.textAlign=`left`,n.font=`400 40px ${r}`,n.fillStyle=`#a9aaa6`,n.fillText(`LAP`,402,272),n.fillText(`WATER`,402,336),n.textAlign=`right`,n.font=`600 58px ${r}`,n.fillStyle=`#e9e9e4`,n.fillText(e.lap,884,276),n.fillText(`${e.water}°`,884,340);for(let t=0;t<38;t++){let r=t/38<e.rpm;n.fillStyle=t>31?r?`#ff3524`:`#3a1512`:r?`#d9d9d2`:`#232524`,n.fillRect(30+t*22.6,392,17,58)}this.tex.needsUpdate=!0}update(e,t,n){this.root.updateWorldMatrix(!0,!1),tO.inv.value.copy(this.root.matrixWorld).invert();let r=this.motion;r.update(e,n.up,n.left,n.fwd,n.kick??0,n.look??0),t+=r.wheelKick;let i=r.torso;this.wheel.quaternion.copy(this.wheelQ).multiply(new wn().setFromAxisAngle(new U(0,0,1),-t)),rO.off.value.copy(i),aE(-t,i),this.hands.forEach((e,t)=>{for(let n of e)n.quaternion.copy(eE[t].roll),n.position.copy(eE[t].rollAt)}),this.head.position.copy(this.headAt).addScaledVector(i,1.15),this.head.rotation.set(r.nod,r.turn,r.tilt,`YXZ`),this.lean&&this.head.quaternion.premultiply(uk.setFromAxisAngle(sk,this.lean))}},uk=new wn;async function dk(e,t=null,n=``){let r=new r9,[i,a]=await Promise.all([r.loadAsync(e),n?r.loadAsync(n):null]);return new lk(i.scene,t,a?.scene??null)}export{y5 as $,eh as $n,cu as $t,CC as A,hp as An,e6 as At,s7 as B,pg as Bn,p4 as Bt,pw as C,a as Cn,nx as Ct,uw as D,sc as Dn,ab as Dt,cw as E,K as En,ob as Et,EC as F,cs as Fn,S4 as Ft,n7 as G,rp as Gn,C_ as Gt,o7 as H,yt as Hn,i4 as Ht,yC as I,wf as In,b4 as It,a7 as J,bf as Jn,e4 as Jt,i7 as K,dd as Kn,J as Kt,TC as L,wn as Ln,x4 as Lt,mC as M,yi as Mn,g4 as Mt,lC as N,vh as Nn,_4 as Nt,sw as O,gs as On,gb as Ot,vC as P,ph as Pn,v4 as Pt,v5 as Q,pr as Qn,es as Qt,r9 as R,M as Rn,C4 as Rt,fw as S,g as Sn,E8 as St,hw as T,W as Tn,T8 as Tt,v7 as U,na as Un,a4 as Ut,c7 as V,c as Vn,o4 as Vt,l7 as W,fp as Wn,t4 as Wt,x5 as X,gg as Xn,fu as Xt,t7 as Y,_o as Yn,_a as Yt,b5 as Z,o as Zn,lo as Zt,nT as _,Sh as _n,vx as _t,gO as a,xc as an,tp as ar,r5 as at,_w as b,Tl as bn,yx as bt,pD as c,Tt as cn,n5 as ct,iT as d,C as dn,t5 as dt,pu as en,S as er,i5 as et,bw as f,ul as fn,bx as ft,Ew as g,Tc as gn,X as gt,Cw as h,wh as hn,mx as ht,hD as i,_r as in,hr as ir,o5 as it,wC as j,mp as jn,y4 as jt,iw as k,_p as kn,sb as kt,cT as l,ei as ln,f5 as lt,ww as m,w as mn,ix as mt,dk as n,_g as nn,U as nr,u5 as nt,fD as o,lu as on,l5 as ot,rT as p,bi as pn,fx as pt,e7 as q,Tf as qn,Sg as qt,nk as r,eg as rn,G as rr,c5 as rt,tk as s,bh as sn,d5 as st,ak as t,q as tn,H as tr,a5 as tt,aT as u,po as un,p5 as ut,eT as v,ol as vn,gx as vt,gw as w,Cn as wn,C8 as wt,vw as x,m as xn,px as xt,yw as y,pl as yn,hx as yt,e9 as z,hs as zn,w4 as zt};
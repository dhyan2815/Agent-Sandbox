// zip without compression (from the old page)
const CRC=Array.from({length:256},(_,n)=>{for(let k=8;k--;)n=n&1?3988292384^n>>>1:n>>>1;return n>>>0}),crc=u=>{let c=-1;for(const x of u)c=CRC[(c^x)&255]^c>>>8;return(c^-1)>>>0};
// zip without compression: [name, bytes] pairs to a Blob
export function zip(L){const parts=[],dir=[];let at=0,dl=0;for(const [name,u] of L){const n=new TextEncoder().encode(name),head=(sig,extra)=>{const v=new DataView(new ArrayBuffer(sig==0x04034b50?30:46)),o=sig==0x04034b50?4:6;v.setUint32(0,sig,true);if(o==6)v.setUint16(4,20,true);v.setUint16(o,20,true);v.setUint16(o+2,2048,true);v.setUint16(o+8,33,true);v.setUint32(o+10,crc(u),true);v.setUint32(o+14,u.length,true);v.setUint32(o+18,u.length,true);v.setUint16(o+22,n.length,true);if(o==6)v.setUint32(42,at,true);return v.buffer};
  const h=head(0x04034b50);parts.push(h,n,u);dir.push(head(0x02014b50),n);at+=30+n.length+u.length;dl+=46+n.length}
 const e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,L.length,true);e.setUint16(10,L.length,true);e.setUint32(12,dl,true);e.setUint32(16,at,true);return new Blob([...parts,...dir,e.buffer],{type:'application/zip'})}

// Vergleicht zwei PNG-Bilder von Chrome (8 Bit, RGB oder RGBA, ohne Interlacing).
import zlib from 'node:zlib';
export function dekodiere(b){
 if(b.readUInt32BE(0)!==0x89504e47)throw Error('Kein PNG');
 let i=8,w=0,h=0,k=0;const id=[];
 while(i<b.length){const n=b.readUInt32BE(i),t=b.toString('latin1',i+4,i+8),d=b.subarray(i+8,i+8+n);i+=12+n;
  if(t==='IHDR'){w=d.readUInt32BE(0);h=d.readUInt32BE(4);k={2:3,6:4}[d[9]];if(d[8]!==8||!k||d[12])throw Error('PNG-Art nicht unterstützt');}else if(t==='IDAT')id.push(d);else if(t==='IEND')break;}
 const r=zlib.inflateSync(Buffer.concat(id)),z=w*k,p=Buffer.alloc(z*h);
 for(let y=0;y<h;y++){const f=r[y*(z+1)],q=y*(z+1)+1,o=y*z;
  for(let x=0;x<z;x++){const a=x>=k?p[o+x-k]:0,u=y?p[o+x-z]:0,c=x>=k&&y?p[o+x-z-k]:0;let v=r[q+x];
   if(f===1)v+=a;else if(f===2)v+=u;else if(f===3)v+=(a+u)>>1;else if(f===4){const e=a+u-c,l=Math.abs(e-a),m=Math.abs(e-u),n=Math.abs(e-c);v+=l<=m&&l<=n?a:m<=n?u:c;}
   p[o+x]=v;}}
 return {w,h,k,p};
}
// Anteil sichtbar verschiedener Bildpunkte, 1 bei anderer Größe.
export function unterschied(a,b,schwelle=24){
 if(a.equals(b))return 0;const x=dekodiere(a),y=dekodiere(b);if(x.w!==y.w||x.h!==y.h)return 1;
 let n=0;for(let i=0,m=x.w*x.h;i<m;i++)for(let c=0;c<3;c++)if(Math.abs(x.p[i*x.k+c]-y.p[i*y.k+c])>schwelle){n++;break;}
 return n/(x.w*x.h);
}

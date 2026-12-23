// Rechnet die automatische Boardlage im Hintergrund, damit die Seite bedienbar bleibt.
import {fitBoard,refineEdges} from '/src/boardfit.mjs';
self.onmessage=e=>{
 try{const img=new Uint8ClampedArray(e.data.buffer),fit=fitBoard(img,e.data.width,e.data.height);self.postMessage({ok:true,fit:refineEdges(img,e.data.width,e.data.height,fit)});}
 catch(err){self.postMessage({ok:false,error:String(err?.message??err)});}
};

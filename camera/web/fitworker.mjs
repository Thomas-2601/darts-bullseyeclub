// Rechnet die automatische Boardlage im Hintergrund, damit die Seite bedienbar bleibt.
import {fitBoard} from '/src/boardfit.mjs';
self.onmessage=e=>{
 try{self.postMessage({ok:true,fit:fitBoard(new Uint8ClampedArray(e.data.buffer),e.data.width,e.data.height)});}
 catch(err){self.postMessage({ok:false,error:String(err?.message??err)});}
};

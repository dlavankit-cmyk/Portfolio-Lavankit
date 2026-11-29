export type Reference = { url: string; width: number; height: number; colors?: Record<string,string> };
// Samples are interior suit pixels in the supplied 1069 × 1120 layout.
// Use the dominant exact RGB triplet in each patch to exclude JPEG edge pixels.
const swatches = {red:[553,183],blue:[473,745],thread:[591,225]};
export async function readReference(file:File, extractSuit:boolean): Promise<Reference> {
  const url=URL.createObjectURL(file);
  try {
    const image=new Image();
    image.src=url;
    await image.decode();
    const res:Reference={url,width:image.naturalWidth,height:image.naturalHeight};
    if(extractSuit){
      const canvas=document.createElement('canvas');
      canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
      const ctx=canvas.getContext('2d',{willReadFrequently:true})!;
      ctx.drawImage(image,0,0);
      res.colors={};
      for(const [key,[x,y]] of Object.entries(swatches)){
        const sx=canvas.width/1069,sy=canvas.height/1120;
        const bytes=ctx.getImageData(Math.floor(x*sx)-2,Math.floor(y*sy)-2,5,5).data;
        const samples=new Map<number,number>();
        for(let i=0;i<bytes.length;i+=4){
          const rgb=(bytes[i]<<16)|(bytes[i+1]<<8)|bytes[i+2];
          samples.set(rgb,(samples.get(rgb)||0)+1);
        }
        const ordered=[...samples].sort((a,b)=>key==='thread'?a[0]-b[0]:b[1]-a[1]);
        res.colors[key]='#'+ordered[0][0].toString(16).padStart(6,'0');
      }
    }
    return res;
  } catch(error){URL.revokeObjectURL(url);throw error;}
}

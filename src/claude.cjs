async function chat({base,key,model,workspace,messages,image,system,fetcher=fetch}){
 if(!model?.trim())throw new Error('Enter your Claude model ID in AI & Chat.');
 const history=(messages||[]).slice(-16).filter(m=>['user','assistant'].includes(m.role)&&typeof m.content==='string').map(m=>({role:m.role,content:[{type:'text',text:m.content.slice(0,16000)}]}));
 if(!history.length||history.at(-1).role!=='user')throw new Error('Enter a message for Claude.');
 if(typeof image==='string'&&image.startsWith('data:image/png;base64,')&&image.length<6000000)history.at(-1).content.push({type:'image',source:{type:'base64',media_type:'image/png',data:image.split(',')[1]}});
 const response=await fetcher(base+'/messages',{method:'POST',headers:{Authorization:'Bearer '+key,'anthropic-version':'2026-10-21','Content-Type':'application/json',...(workspace?{'anthropic-workspace-id':workspace}:{})},signal:AbortSignal.timeout(60000),body:JSON.stringify({model,system,max_tokens:1800,messages:history})});
 if(!response.ok)throw new Error('Claude request failed ('+response.status+'). Check your model, API key and workspace.');const result=await response.json();const answer=(result.content||[]).filter(b=>b.type==='text').map(b=>b.text).join('\n\n');if(!answer.trim())throw new Error('Claude returned no text answer.');return answer;
}
module.exports={chat};

const BASE=import.meta.env.VITE_API_URL||'http://localhost:5000/api';
export async function api(path,options={}){
 const res=await fetch(BASE+path,{credentials:'include',headers:{'Content-Type':'application/json',...(options.headers||{})},...options});
 const data=await res.json().catch(()=>({}));if(!res.ok)throw new Error(data.error||'Something went wrong');return data;
}
export const post=(p,data)=>api(p,{method:'POST',body:JSON.stringify(data)});
export const patch=(p,data)=>api(p,{method:'PATCH',body:JSON.stringify(data)});

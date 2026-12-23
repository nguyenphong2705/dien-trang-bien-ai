import {NextResponse} from 'next/server';
import {normalizeEmail,validCredentials,registerAccount} from '@/engine/accounts';
export const runtime='nodejs';
export async function POST(request:Request){
 if(request.headers.get('origin')!==new URL(request.url).origin)return NextResponse.json({error:'Yêu cầu không hợp lệ'},{status:403});
 try{if(Number(request.headers.get('content-length')||0)>4096)return NextResponse.json({error:'Dữ liệu quá lớn'},{status:413});const text=await request.text();if(text.length>4096)return NextResponse.json({error:'Dữ liệu quá lớn'},{status:413});const body=JSON.parse(text);const email=normalizeEmail(body.email),name=typeof body.name==='string'?body.name.trim().slice(0,80):'';if(!validCredentials(email,body.password)||!name)return NextResponse.json({error:'Nhập tên, email hợp lệ và mật khẩu từ 10 ký tự.'},{status:400});await registerAccount(email,body.password,name);return NextResponse.json({ok:true},{status:201})}catch(error){if((error as {code?:string}).code==='23505')return NextResponse.json({error:'Email đã được sử dụng.'},{status:409});console.error('Account registration unavailable',error);return NextResponse.json({error:'Không thể tạo tài khoản. Vui lòng thử lại sau.'},{status:503})}
}

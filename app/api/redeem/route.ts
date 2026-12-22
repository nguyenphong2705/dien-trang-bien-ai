import {randomUUID} from 'node:crypto';
import {NextResponse} from 'next/server';
import {auth} from '@/auth';
import {database} from '@/engine/database';
import {ensureAdminTables,sameOrigin} from '@/engine/admin';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function POST(request:Request){
 const session=await auth(),id=session?.user?.id;if(!id)return NextResponse.json({error:'Hãy đăng nhập để nhận quà'},{status:401});if(!sameOrigin(request))return NextResponse.json({error:'Nguồn không hợp lệ'},{status:403});
 let code='';try{const body=await request.json();code=typeof body.code==='string'?body.code.trim().toUpperCase():''}catch{return NextResponse.json({error:'Dữ liệu không hợp lệ'},{status:400})}if(!/^[A-Z0-9_-]{3,32}$/.test(code))return NextResponse.json({error:'Mã không hợp lệ'},{status:400});
 try{await ensureAdminTables();const client=await database().connect();try{
  await client.query('BEGIN');const profile=await client.query('SELECT blocked FROM player_profiles WHERE user_id=$1 FOR UPDATE',[id]);if(!profile.rowCount||profile.rows[0].blocked){await client.query('ROLLBACK');return NextResponse.json({error:'Tài khoản chưa sẵn sàng hoặc đã bị khóa'},{status:403})}
  const result=await client.query('SELECT * FROM gift_codes WHERE code=$1 FOR UPDATE',[code]);const gift=result.rows[0];if(!gift||!gift.active||gift.uses>=gift.max_uses||(gift.expires_at&&new Date(gift.expires_at).getTime()<=Date.now())){await client.query('ROLLBACK');return NextResponse.json({error:'Mã không tồn tại, đã hết hạn hoặc hết lượt'},{status:400})}
  const existing=await client.query('SELECT 1 FROM gift_redemptions WHERE code=$1 AND user_id=$2',[code,id]);if(existing.rowCount){await client.query('ROLLBACK');return NextResponse.json({error:'Bạn đã nhận mã này rồi'},{status:409})}
  const save=await client.query('SELECT state, updated_at::text AS version FROM game_saves WHERE user_id=$1 FOR UPDATE',[id]);if(!save.rowCount){await client.query('ROLLBACK');return NextResponse.json({error:'Dữ liệu game chưa được lưu. Hãy đợi tự lưu rồi thử lại.'},{status:409})}
  const reward={coins:gift.reward_coins,food:gift.reward_food,wood:gift.reward_wood,stone:gift.reward_stone};const state=save.rows[0].state;for(const [key,value] of Object.entries(reward)){const current=state[key];if(typeof current!=='number'||!Number.isSafeInteger(current)||current<0||!Number.isSafeInteger(current+value)){await client.query('ROLLBACK');return NextResponse.json({error:'Tài nguyên trong bản lưu không hợp lệ'},{status:409})}state[key]=current+value}const grant=randomUUID();state._resourceGrant=grant;
  const updated=await client.query('UPDATE game_saves SET state=$2::jsonb,updated_at=now() WHERE user_id=$1 RETURNING updated_at::text AS version',[id,JSON.stringify(state)]);await client.query('INSERT INTO gift_redemptions(code,user_id) VALUES($1,$2)',[code,id]);await client.query('UPDATE gift_codes SET uses=uses+1 WHERE code=$1',[code]);await client.query('COMMIT');return NextResponse.json({ok:true,reward,grant,previousVersion:save.rows[0].version,version:updated.rows[0].version});
 }catch(e){await client.query('ROLLBACK');throw e}finally{client.release()}}catch(error){console.error('Redeem failed',error);return NextResponse.json({error:'Không thể nhận quà, vui lòng thử lại'},{status:500})}
}

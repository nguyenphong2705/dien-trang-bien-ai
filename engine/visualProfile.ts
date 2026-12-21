export type VisualProfile = {tier:number;stage:number;wall:number;roof:number;trim:number;banner:number};
const palettes=[
  {wall:0xc9a26b,roof:0xb59655,trim:0x755038,banner:0x789c65},
  {wall:0xb99066,roof:0x995b42,trim:0x674332,banner:0x76956d},
  {wall:0xd8c6a4,roof:0xa5503d,trim:0x73513c,banner:0xc29a50},
  {wall:0xc9c8b7,roof:0x864b3c,trim:0x556d60,banner:0x53877b},
  {wall:0xaaa79b,roof:0x823e35,trim:0x6f4d39,banner:0x9d453c},
  {wall:0xd1c6ad,roof:0x536c6a,trim:0x745b42,banner:0xb49751},
];
export function visualProfile(rankLevel:number|undefined):VisualProfile {
  const level=Math.max(1,Math.min(60,Math.floor(rankLevel??1)));
  const tier=Math.floor((level-1)/10),within=(level-1)%10+1;
  return {tier:tier+1,stage:within===10?4:within>=7?3:within>=4?2:1,...palettes[tier]};
}

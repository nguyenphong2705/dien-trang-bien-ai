import type {GameState} from '@/types/game';
export type Point={x:number;y:number};
export function roads(s:GameState):Point[]{return s.buildings.filter(b=>b.kind==='Đường đất'||b.kind==='Đường lát đá').map(b=>({x:b.x,y:b.y}))}
// Bounded breadth-first search across the small road graph.
export function roadPath(tiles:Point[],start:Point,end:Point):Point[]{
 const key=(p:Point)=>`${p.x},${p.y}`,allowed=new Set(tiles.map(key)),origin=key(start),target=key(end);
 if(!allowed.has(origin)||!allowed.has(target))return [];
 const queue=[start],parents=new Map<string,string|null>([[origin,null]]);
 for(let i=0;i<queue.length;i++){const p=queue[i];if(key(p)===target)break;for(const [dx,dy] of [[0,1],[1,0],[0,-1],[-1,0]]){const n={x:p.x+dx,y:p.y+dy},id=key(n);if(allowed.has(id)&&!parents.has(id)){parents.set(id,key(p));queue.push(n)}}}
 if(!parents.has(target))return [];const result:Point[]=[];let current:string|null=target;while(current!==null){const [x,y]=current.split(',').map(Number);result.push({x,y});current=parents.get(current)??null}return result.reverse();
}

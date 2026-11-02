import type { PriceDocument, PriceRow } from './model';
export interface NoteNode { text: string; children: NoteNode[] }
export interface NoteCard { title: string; items: NoteNode[] }
export interface DocumentNode { title: string; level: number; rows: PriceRow[]; children: DocumentNode[] }
export const sectionTree = (sections: PriceDocument['sections']) => {
  const roots: DocumentNode[] = [], stack: DocumentNode[] = [];
  for (const section of sections) {
    const node: DocumentNode = {...section,children:[]};
    while (stack.length && stack[stack.length-1].level >= node.level) stack.pop();
    if (stack.length) stack[stack.length-1].children.push(node); else roots.push(node);
    stack.push(node);
  }
  return roots;
};
export const noteTree = (rows: PriceRow[]): NoteNode[] => {
  const roots: NoteNode[] = [], stack: {depth:number;node:NoteNode}[]=[];
  for (const row of rows) {
    const node: NoteNode={text:row.label,children:[]};
    while(stack.length&&stack[stack.length-1].depth>=row.depth)stack.pop();
    if(stack.length)stack[stack.length-1].node.children.push(node);else roots.push(node);
    stack.push({depth:row.depth,node});
  }
  return roots;
};
export const noteCards = (rows: PriceRow[]): NoteCard[] => {
  const grouped=new Map<string,PriceRow[]>(), ancestors:PriceRow[]=[];
  for(const row of rows){
    while(ancestors.length&&ancestors[ancestors.length-1].depth>=row.depth)ancestors.pop();
    if(row.kind!=='note'){ancestors.push(row);continue;}
    const parent=[...ancestors].reverse().find(ancestor=>ancestor.kind!=='note');
    const title=parent ? `${parent.label} · 服务说明` : '服务说明';
    if(!grouped.has(title))grouped.set(title,[]);
    grouped.get(title)!.push(row);
    ancestors.push(row);
  }
  return [...grouped].map(([title,notes])=>({title,items:noteTree(notes)}));
};
export const comparisonRows = (node: DocumentNode): PriceRow[] => node.children.flatMap(child=>{
  const prices=child.rows.filter(row=>row.kind!=='note');
  if(!prices.length)return [];
  if(prices.length===1){const row=prices[0];return [{...row,label:row.label===child.title?child.title:`${child.title} · ${row.label}`,depth:0}];}
  return [{label:child.title,quote:prices.map(row=>`${row.label} ${row.quote}`).join('；'),depth:0,kind:'quote'}];
});

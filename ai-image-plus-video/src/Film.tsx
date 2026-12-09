import React from "react";
import {AbsoluteFill,Audio,Img,Sequence,interpolate,spring,staticFile,useCurrentFrame,useVideoConfig} from "remotion";
const scenes=[
 {tag:"AI 生图 PLUS",title:"把成长故事\n画成一本绘本",sub:"每一次小小成长，都值得被珍藏",img:2,color:"#f8dbc7",num:"01"},
 {tag:"STEP 01 · 抠图",title:"留下主角\n让故事开始",sub:"去除背景，提取孩子的专属角色",img:4,color:"#e3ecdd",num:"02"},
 {tag:"STEP 02 · 保存角色",title:"保存一次角色\n随时继续创作",sub:"放进「我的角色」，下一次直接使用",img:3,color:"#f8dfc7",num:"03"},
 {tag:"STEP 03 · 角色组图",title:"同一个主角\n走进更多故事",sub:"填写场景描述，生成不同成长画面",img:7,color:"#dce9e8",num:"04"},
 {tag:"STEP 04 · 编辑画面",title:"摆一摆，调一调\n画面更有故事感",sub:"在编辑器中组合素材、调整背景与布局",img:1,color:"#f7e4cd",num:"05"},
 {tag:"AI 生图 PLUS",title:"让成长的每一页\n都有迹可循",sub:"保存角色 · 延续创作 · 轻松编辑",img:2,color:"#e7e3ee",num:"06"}
];
const Scene:React.FC<{s:typeof scenes[0], i:number}> = ({s,i})=>{const f=useCurrentFrame();const {fps}=useVideoConfig();const p=spring({frame:f,fps,config:{damping:16}});const x=interpolate(p,[0,1],[80,0]); const enter=1-p;
const offsets=[[0,70,-5],[-90,0,4],[80,30,-4],[0,-90,3],[-80,45,-3],[0,75,6]][i];
const cardTransform=`translate(${offsets[0]*enter}px, ${offsets[1]*enter}px) rotate(${offsets[2]*enter + (i%2 ? -1 : 1)}deg) scale(${.92+.08*p})`;
const sticker=spring({frame:f-65,fps,config:{damping:11,stiffness:125}}); const phase=(f-65)/7+i*1.4; const bounce=-Math.abs(Math.sin(phase))*16; const sway=Math.sin(phase*.72)*8; const squash=1+Math.sin(phase*2)*.045;const zoom=interpolate(f,[0,20,48,72,110,149],[1,1,[1.8,2.1,2.25,2.3,2.1,1.8][i],[1.8,2.1,2.25,2.3,2.1,1.8][i],[1.65,1.95,1.85,2.05,1.85,1.65][i],[1.72,1.95,1.85,2.05,1.85,1.72][i]],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
// Each pair identifies the visible page heading or toolbar, then its main artwork.
const targets:Record<number,[number,number,number,number]>={2:[60,13,60,55],4:[50,21,57,58],3:[31,13,49,35],7:[19,12,68,29],1:[9,11,52,58]};
const [hx,hy,ax,ay]=targets[s.img]; const fx=interpolate(f,[0,72,110,149],[hx,hx,ax,ax],{extrapolateLeft:"clamp",extrapolateRight:"clamp"}); const fy=interpolate(f,[0,72,110,149],[hy,hy,ay,ay],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
const tx=(50-fx)*6.1*zoom; const ty=(50-fy)*3.22*zoom;return <AbsoluteFill style={{background:s.color,overflow:"hidden",fontFamily:"Microsoft YaHei, sans-serif",color:"#282228"}}>
<div style={{position:"absolute",inset:18,border:"2px solid #ffffff80",borderRadius:26}}/>
<div style={{position:"absolute",top:-80,left:-80,width:380,height:380,borderRadius:"50%",background:"#fff7df",transform:`translateX(${f*.12}px)`}}/>
<div style={{position:"absolute",right:-110,top:300,width:270,height:270,borderRadius:"50%",background:"#efbba5",opacity:.48,transform:`translateY(${-f*.16}px)`}}/>
<div style={{position:"absolute",top:62,left:62,fontSize:21,fontWeight:800,letterSpacing:3,color:"#8d5b51"}}>{s.tag}</div>
<div style={{position:"absolute",top:58,right:65,fontSize:22,fontWeight:800,color:"#a7786e"}}>{s.num} / 06</div>
<div style={{position:"absolute",top:120,left:62,right:48,fontSize:52,lineHeight:1.27,whiteSpace:"pre-line",fontWeight:900,letterSpacing:1,transform:`translateY(${x*.4}px)`,opacity:p}}>{s.title}</div>
<div style={{position:"absolute",top:292,left:63,right:50,fontSize:23,lineHeight:1.5,color:"#715d5a",opacity:p}}>{s.sub}</div>
<div style={{position:"absolute",top:398,left:46,width:628,height:340,background:"#fff9f0",borderRadius:13,boxShadow:"0 14px 32px #6d504b35",transform:`translateX(${x}px) rotate(-2deg)`}} />
<div style={{position:"absolute",top:391,left:46,width:628,height:340,background:"#fff",border:"9px solid #fffaf2",boxSizing:"border-box",boxShadow:"0 10px 25px #503c3b33",overflow:"hidden",transform:cardTransform}}><Img
 src={staticFile(`s${s.img}.png`)}
 style={{
  width: "100%",
  height: "100%",
  objectFit: "contain",
  transform: `translate(${tx}px, ${ty}px) scale(${zoom})`,
  transformOrigin: "center center",
  translate: "-0.9px 45.2px"
 }}
/></div>
<div style={{position:"absolute",top:370,right:75,width:110,height:30,background:"#f3ce83aa",transform:"rotate(8deg)"}}/>
<div style={{position:"absolute",top:715,left:68,width:120,height:22,background:"#eaa595aa",transform:"rotate(-9deg)"}}/>
<div style={{position:"absolute",bottom:103,right:i%2?35:30,width:i===0||i===5?225:170,height:i===0||i===5?218:225,transform:`translate(${sway}px, ${(1-sticker)*100+bounce}px) rotate(${(i%2?1:-1)*(1-sticker)*25+sway}deg) scale(${Math.max(0,sticker)*squash}, ${Math.max(0,sticker)*(2-squash)})`,transformOrigin:"bottom center",filter:"drop-shadow(3px 4px 0 #fff) drop-shadow(-3px -3px 0 #fff) drop-shadow(0 7px 8px #8b6a5b55)",pointerEvents:"none"}}><Img src={staticFile(i===0||i===5?"child-desk.png":"child.png")} style={{width:"100%",height:"100%",objectFit:"contain"}}/></div>
<div style={{position:"absolute",bottom:92,left:62,fontSize:22,fontWeight:800,letterSpacing:2,color:"#896e68"}}>✦ &nbsp; AI 创作孩子的成长绘本</div>
<div style={{position:"absolute",bottom:49,left:62,right:62,height:2,background:"#a98c7c77"}}/><div style={{position:"absolute",bottom:44,left:62,width:`${(f/150)*596}px`,height:6,background:"#ae756a",borderRadius:4}}/>
<div style={{position:"absolute",bottom:145,right:64,fontSize:55,color:"#be8879",transform:`rotate(${f*.2}deg)`}}>✳</div>
</AbsoluteFill>};
export const Film=()=> <AbsoluteFill>{scenes.map((s,i)=><Sequence key={i} from={i*150} durationInFrames={150}><Scene s={s} i={i}/></Sequence>)}<Audio src={staticFile("upbeat.wav")} volume={(frame)=>{const t=frame%150; return interpolate(t,[0,8,18,45,65,149],[.38,.24,.20,.20,.38,.38],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});}}/>{scenes.map((_,i)=><Sequence key={`voice${i}`} from={i*150+[9,12,10,12,9,10][i]} durationInFrames={130}><Audio src={staticFile(`narration${i}.mp3`)} volume={1}/></Sequence>)}</AbsoluteFill>;



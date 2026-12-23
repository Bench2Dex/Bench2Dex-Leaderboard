/* A single score axis, from Earth to the Moon. The rocket tracks published data. */
(function(){
  "use strict";
  const root=document.getElementById("moonshot");if(!root)return;
  const R=window.BenchResults,esc=R.escape,api=R.moonshot,$=id=>document.getElementById(id);
  const frame={width:1200,height:690},start={x:78,y:630},end={x:1088,y:82};
  const scoreBreakpoint=50,breakpointFraction=.25;
  const bracket={near:-12,far:-19,captionY:-26,captionFraction:.37};
  const tickValues=maximum=>[0,scoreBreakpoint/2,scoreBreakpoint,...Array.from({length:5},(_,i)=>scoreBreakpoint+(i+1)*(maximum-scoreBreakpoint)/5)];
  const moonCaptionBox={x:frame.width-128,y:12,w:104,h:44};
  const labelHeight=26,logoCenterX=35,logoInset=1,inputGap=7;
  const compactConnectorHeights=3.5;
  const maxNameWidth=164;
  const nameWidth=p=>R.policyName(p.policy).length*(p.rank<=3?7.8:7.3);
  const logoSize=rank=>rank===1?30:rank<=3?28:labelHeight;
  const length=Math.hypot(end.x-start.x,end.y-start.y),tangent={x:(end.x-start.x)/length,y:(end.y-start.y)/length};
  const normal={x:-tangent.y,y:tangent.x},angle=Math.atan2(tangent.y,tangent.x)*180/Math.PI;
  const percent=v=>Number.isFinite(v)?`${v.toFixed(1)}%`:"NR",fixed=v=>Number.isFinite(v)?v.toFixed(2):"NR",ratio=v=>Number.isFinite(v)?v.toFixed(3):"NR";
  const variantLabel=p=>p.variantLabel && !/^w\/o? tactile$/i.test(p.variantLabel) ? p.variantLabel : "";
  const inputLabel=p=>[p.usesTactile===true ? "+ Tactile" : "",p.usesPrivilegedInputs ? "+ Privileged inputs" : ""].filter(Boolean).join(" ");
  const title=p=>[R.policyName(p),variantLabel(p),inputLabel(p)].filter(Boolean).join(" · ");
  const overlap=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
  const pad=(b,n)=>({x:b.x-n,y:b.y-n,w:b.w+2*n,h:b.h+2*n});
  let current=null,geometry=null,groupKey="",trackKey="policy",scopeKey="all",activeId=null;
  function rocketAt(point){
    const width=100,height=28.125,noseY=16.09375,radians=angle*Math.PI/180;
    const corners=[-width,0].flatMap(x=>[-noseY,height-noseY].map(y=>({x:x*Math.cos(radians)-y*Math.sin(radians),y:x*Math.sin(radians)+y*Math.cos(radians)})));
    let scale=1;
    for(const c of corners){
      if(c.x<0)scale=Math.min(scale,(point.x-8)/-c.x);else if(c.x>0)scale=Math.min(scale,(frame.width-8-point.x)/c.x);
      if(c.y<0)scale=Math.min(scale,(point.y-8)/-c.y);else if(c.y>0)scale=Math.min(scale,(frame.height-8-point.y)/c.y);
    }
    const minX=Math.min(...corners.map(c=>c.x))*scale,maxX=Math.max(...corners.map(c=>c.x))*scale,minY=Math.min(...corners.map(c=>c.y))*scale,maxY=Math.max(...corners.map(c=>c.y))*scale;
    return {...point,angle,width:width*scale,height:height*scale,noseY:noseY*scale,box:{x:point.x+minX,y:point.y+minY,w:maxX-minX,h:maxY-minY}};
  }
  function rocketClearance(box,rocket,margin,slope){
    if(!overlap(box,pad(rocket.box,Math.SQRT2*margin)))return 0;
    // Check the rotated sprite bounds so empty space above the tail can hold labels.
    const left=box.x-rocket.x,right=left+box.w,top=box.y-rocket.y,bottom=top+box.h;
    const near=left*tangent.x+bottom*tangent.y,far=right*tangent.x+top*tangent.y;
    const upper=left*normal.x+top*normal.y,lower=right*normal.x+bottom*normal.y;
    if(near>=margin||far<=-rocket.width-margin||upper>=rocket.height-rocket.noseY+margin)return 0;
    return Math.max(0,(lower+rocket.noseY+margin)/(normal.y-slope*normal.x));
  }
  function labelWidth(p,scale){
    const titleWidth=(p.variant?nameWidth(p):Math.min(maxNameWidth,nameWidth(p)))+(p.variant ? (p.variant.length+1)*5.3 : 0);
    const scoreWidth=p.inputs ? fixed(p.score).length*6+inputGap+p.inputs.length*5.6 : 0;
    return (Math.max(59+titleWidth,59+scoreWidth,89))*scale;
  }
  function projection(box){
    const x=box.x-start.x,y=box.y-start.y;
    return {
      left:x*tangent.x+(y+box.h)*tangent.y,
      right:(x+box.w)*tangent.x+y*tangent.y,
      top:x*normal.x+y*normal.y,
      bottom:(x+box.w)*normal.x+(y+box.h)*normal.y,
    };
  }
  function layoutBelow(points,initialScale,ticks){
    const perpendicular=normal.x/normal.y;
    let placed=[],complete=null;
    for(let attempt=0;attempt<16;attempt++){
      const scale=initialScale*.96**attempt,gap=2.1*scale,logoOffset=logoCenterX*scale;
      placed=[];
      for(const p of points){
        const w=labelWidth(p,scale),h=logoSize(p.rank)*scale;
        const last=placed.at(-1);
        const obstacles=[...ticks,...placed.map(label=>pad(label.box,gap))];
        let best;
        for(const slope of [0,perpendicular]){
          if(best&&best.distance<=compactConnectorHeights*h)break;
          const across=normal.y+slope*normal.x;
          // Clear the score ticks and let successive ranks descend in small steps.
          let drop=Math.max((2+logoOffset*normal.x)/across,last?last.box.y+12-p.y:0);
          for(let step=0;step<=obstacles.length+1;step++){
            const box={x:p.x-logoOffset+drop*slope,y:p.y+drop,w,h};
            if(box.x<14||box.x+w>frame.width-14||box.y+h>frame.height-22)break;
            const hits=obstacles.filter(obstacle=>overlap(box,obstacle)>1e-8);
            if(!hits.length){
              const distance=drop*Math.hypot(1,slope);
              if(!best||distance<best.distance)best={box,distance};
              break;
            }
            drop+=Math.max(...hits.map(obstacle=>{
              const down=obstacle.y+obstacle.h-box.y;
              const right=slope>0?(obstacle.x+obstacle.w-box.x)/slope:Infinity;
              return Math.min(down,right);
            }))+.01;
          }
        }
        if(!best)break;
        placed.push({...p,...best,scale});
      }
      if(placed.length!==points.length)continue;
      complete??=placed;
      if(placed.every(p=>p.distance<=210))return placed;
    }
    return complete??placed;
  }
  function layout(entries,viewport=1200,splitScore=null){
    // Scores use a 0–100 reference scale; faster-than-expert results stay uncapped.
    const maximum=Math.max(100,Math.ceil((entries[0]?.score||0)/10)*10);
    const point=score=>{
      const fraction=score<=scoreBreakpoint
        ? breakpointFraction*score/scoreBreakpoint
        : breakpointFraction+(1-breakpointFraction)*(score-scoreBreakpoint)/(maximum-scoreBreakpoint);
      return {x:start.x+(end.x-start.x)*fraction,y:start.y+(end.y-start.y)*fraction};
    };
    const mora=entries.find(e=>e.policy.id==="mora_v0");
    const lowerScore=mora?.score??splitScore;
    const points=entries.map(e=>({...e,...point(e.score),variant:variantLabel(e.policy),inputs:inputLabel(e.policy),
      below:lowerScore!==null && e.score<lowerScore}));
    const upperPoints=points.filter(p=>!p.below).reverse(),lowerPoints=points.filter(p=>p.below);
    const rocket=points.length?rocketAt(points[0]):null;
    const initialScale=Math.min(1,Math.max(.96,frame.width/Math.max(320,viewport)*.85));
    const axisSlope=tangent.y/tangent.x,connectorSlopes=[0,-normal.x/normal.y];
    // Offset the middle of a long stack to leave space above the leaders.
    const dense=upperPoints.length>=16;
    const upperScale=dense ? .74 : lowerPoints.length ? .81 : initialScale;
    const leaderCount=Math.floor(upperPoints.length*.45);
    const verticalLimit=upperPoints.length>14 ? 2 : compactConnectorHeights;
    const bracketEnd=length*breakpointFraction;
    const captionCenter=bracketEnd*bracket.captionFraction,captionHalfWidth=viewport<=600?115:70;
    const captionTop=bracket.captionY-(viewport<=600?24:14);
    let placed=[];
    for(let attempt=0;attempt<16;attempt++){
      // Try a compact layout before reducing the logo below 20 SVG units.
      const compact=!dense && attempt>0 && upperScale*.94<=.8;
      const scale=compact ? .78*.94**(attempt-1) : upperScale*.94**attempt;
      const gap=(dense ? 1.8 : compact ? 1.25 : 2.1)*scale;
      placed=[];
      // Place lower ranks first. Try the orbit normal only when a compact vertical line does not fit.
      for(const p of upperPoints){
        const below=placed.at(-1);
        const w=labelWidth(p,scale),h=logoSize(p.rank)*scale;
        // In the offset stack, attach the line under the label instead of the logo.
        const offset=dense && p.rank>leaderCount && p.x>point(scoreBreakpoint).x+2*h;
        const anchorOffset=offset ? Math.min(w-5,118*scale) : logoCenterX*scale;
        const xAtPoint=p.x-anchorOffset;
        const minX=below?.box.x??14,maxX=frame.width-14-w;
        const maxLabelCenterY=below ? below.box.y+below.box.h/2-(dense ? h*.55 : gap) : Infinity;
        const obstacles=placed.map(label=>pad(label.box,gap));
        let best;
        for(const slope of connectorSlopes){
          if(best&&best.distance<=(offset ? 1.8 : verticalLimit)*h)break;
          // Keep the right edge of the label above the axis as the box moves up.
          let rise=Math.max(7*scale,(3*scale-(w-anchorOffset)*axisSlope)/(1+slope*axisSlope));
          rise=Math.max(rise,p.y-h/2-maxLabelCenterY);
          if(slope<0)rise=Math.max(rise,(maxX-xAtPoint)/slope);
          for(let step=0;step<=obstacles.length+1;step++){
            const box={x:xAtPoint+rise*slope,y:p.y-h-rise,w,h};
            if(box.x<minX-1e-8||box.x>maxX+1e-8||box.y<14)break;
            const hits=obstacles.filter(obstacle=>overlap(box,obstacle)>1e-8);
            const shipRise=rocket?rocketClearance(box,rocket,3*scale,slope):0;
            const bounds=projection(box);
            const bracketHit=bounds.left<bracketEnd+1&&bounds.right>0&&bounds.top<bracket.near+2&&bounds.bottom>bracket.far-2;
            const captionHit=bounds.left<captionCenter+captionHalfWidth&&bounds.right>captionCenter-captionHalfWidth
              &&bounds.top<bracket.captionY+6&&bounds.bottom>captionTop;
            const noteRise=bracketHit||captionHit?(bounds.bottom-(captionHit?captionTop:bracket.far-2)+1)/(normal.y-slope*normal.x):0;
            if(!hits.length&&shipRise<=1e-8&&noteRise<=1e-8){
              const distance=rise*Math.hypot(1,slope);
              if(!best||distance<best.distance)best={box,distance};
              break;
            }
            // Clear each obstacle by passing above it or to its left.
            rise+=Math.max(shipRise,noteRise,...hits.map(obstacle=>{
              const above=box.y+h-obstacle.y;
              const left=slope<0?(box.x+w-obstacle.x)/-slope:Infinity;
              return Math.min(above,left);
            }))+.01;
          }
        }
        if(!best)break;
        placed.push({...p,box:best.box,scale,anchorOffset});
      }
      placed.reverse();
      if(placed.length!==upperPoints.length)continue;
      // Keep dense groups close to the orbit while preserving rank order.
      if(scale>.8 && placed.some(p=>p.y-p.box.y-p.box.h>=190))continue;
      break;
    }
    const tickSize=viewport<=600?22:13;
    const tickBoxes=tickValues(maximum).map(score=>{
      const p=point(score);
      return {x:p.x+normal.x*21-tickSize*.75,y:p.y+normal.y*21+4-tickSize,w:tickSize*1.5,h:tickSize+4};
    });
    placed.push(...layoutBelow(lowerPoints,initialScale,tickBoxes));
    placed.sort((a,b)=>b.score-a.score);
    for(const p of placed){
      p.logo={x:p.box.x+logoCenterX*p.scale,y:p.box.y+p.box.h/2};
      p.anchor={x:p.box.x+(p.anchorOffset??logoCenterX*p.scale),y:p.below?p.box.y:p.box.y+p.box.h};
    }
    const moonCaption=placed.some(label=>overlap(label.box,pad(moonCaptionBox,4)))
      ? {...moonCaptionBox,y:end.y+24}
      : moonCaptionBox;
    return {labels:placed,points,rocket,maximum,point,moonCaption};
  }
  function scene(){
    const mora=trackKey==="policy"&&scopeKey!=="all" ? api.data(groupKey).plotted.find(e=>e.policy.id==="mora_v0") : null;
    geometry=layout(current.plotted,root.getBoundingClientRect?.().width||1200,mora?.score??null);
    const {labels,points,rocket,maximum,point,moonCaption}=geometry;
    const ticks=tickValues(maximum).map(value=>{
      const p=point(value),nx=normal.x,ny=normal.y,atBreakpoint=value===scoreBreakpoint;
      const halfLength=atBreakpoint?7:5,labelX=p.x+nx*21,labelY=p.y+ny*21+4;
      return `<g class="moonshot-score-tick${atBreakpoint?" is-scale-break":""}"><line x1="${p.x-nx*halfLength}" y1="${p.y-ny*halfLength}" x2="${p.x+nx*halfLength}" y2="${p.y+ny*halfLength}"/><text x="${labelX}" y="${labelY}" text-anchor="middle">${value.toFixed(0)}</text></g>`;
    }).join("");
    const compressedLength=length*breakpointFraction;
    const scaleBracket=`<g class="moonshot-scale-bracket" transform="translate(${start.x} ${start.y}) rotate(${angle})" aria-hidden="true"><path d="M 0 ${bracket.near} V ${bracket.far} H ${compressedLength} V ${bracket.near}"/><text x="${compressedLength*bracket.captionFraction}" y="${bracket.captionY}" text-anchor="middle">0–${scoreBreakpoint} · ${breakpointFraction*100}% of orbit</text></g>`;
    const links=labels.map(p=>`<path class="moonshot-connector" data-link-policy="${esc(p.policy.id)}" d="M ${p.x} ${p.y} L ${p.anchor.x} ${p.anchor.y}"/>`).join("");
    const callouts=labels.map(p=>{
      const inset=p.policy.id==="VITRA2-preview" ? 4 : logoInset;
      const size=logoSize(p.rank),x=logoCenterX-size/2,textOffset=(size-labelHeight)/2;
      const classes="moonshot-label"+(p.rank<=3?" is-podium":"")+(p.rank===1?" is-leading":"");
      return `<g class="${classes}" data-plot-policy="${esc(p.policy.id)}" data-rank="${p.rank}" data-score="${p.score}" data-score-x="${p.x}" data-score-y="${p.y}" data-label-x="${p.box.x}" data-label-y="${p.box.y}" data-label-width="${p.box.w}" data-label-height="${p.box.h}" transform="translate(${p.box.x} ${p.box.y}) scale(${p.scale})">
        <a href="${esc(p.policy.modelUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Rank ${p.rank}. ${esc(title(p.policy))}: Score ${fixed(p.score)}. Open model website.">
          <rect class="label-hit" width="${p.box.w/p.scale}" height="${size}"/>
          <text class="label-rank" x="8" y="${17+textOffset}" text-anchor="middle">#${p.rank}</text>
          <rect class="label-logo-bg" x="${x}" y="0" width="${size}" height="${size}" rx="7"/>
          <image class="label-logo-image" href="${esc(p.policy.logoPath)}" x="${x+inset}" y="${inset}" width="${size-2*inset}" height="${size-2*inset}"/>
          <text class="label-name" ${nameWidth(p)>maxNameWidth&&!p.variant?`textLength="${maxNameWidth}" lengthAdjust="spacingAndGlyphs"`:""} x="55" y="${10+textOffset}">${esc(R.policyName(p.policy))}${p.variant?`<tspan class="label-variant"> ${esc(p.variant)}</tspan>`:""}</text>
          <text class="label-score" x="55" y="${23+textOffset}">${fixed(p.score)}${p.inputs?`<tspan class="label-variant label-input" dx="${inputGap}"> ${esc(p.inputs)}</tspan>`:""}</text>
        </a>
      </g>`;
    }).join("");
    const markers=points.map(p=>`<g class="moonshot-point${p.rank<=3?" is-podium":""}" data-plot-policy="${esc(p.policy.id)}"><circle cx="${p.x}" cy="${p.y}" r="3"/></g>`).join("");
    const flight=rocket?`<path class="moonshot-path" d="M ${start.x} ${start.y} L ${rocket.x} ${rocket.y}"/><path class="moonshot-path-future" d="M ${rocket.x} ${rocket.y} L ${end.x} ${end.y}"/>`:"";
    const ship=rocket?`<g class="moonshot-rocket" data-rocket-policy="${esc(points[0].policy.id)}" data-rocket-score="${points[0].score}" data-rocket-anchor="nose" data-rocket-x="${rocket.x}" data-rocket-y="${rocket.y}" transform="translate(${rocket.x} ${rocket.y}) rotate(${angle})" role="img" aria-label="Rocket nose marks the highest eligible Score"><image href="assets/img/moonshot-rocket-premium.webp" x="${-rocket.width}" y="${-rocket.noseY}" width="${rocket.width}" height="${rocket.height}"/></g>`:"";
    const zeroTick={x:start.x+normal.x*21,y:start.y+normal.y*21+4};
    const captionRight=moonCaption.x+moonCaption.w;
    const moonTarget=`<g class="moonshot-target" aria-hidden="true"><circle cx="${end.x}" cy="${end.y}" r="3" fill="#b9852e"/><circle cx="${end.x}" cy="${end.y}" r="7" fill="none" stroke="#a4732c" stroke-opacity=".9"/><text x="${captionRight}" y="${moonCaption.y+18}" text-anchor="end">THE MOON</text><text class="target-value" x="${captionRight}" y="${moonCaption.y+40}" text-anchor="end">${maximum.toFixed(0)}</text></g>`;
    return `<p class="sr-only" id="moonshot-plot-desc">One diagonal Score axis runs from Earth to the Moon. The first 50 points occupy one quarter of the orbit. ${esc(R.scoreFormula)} Efficiency is uncapped. Higher scores are farther along the orbit. All three complete Overall metrics are required. Missing scores remain unranked. The rocket nose marks the highest eligible Score.</p><svg viewBox="0 0 ${frame.width} ${frame.height}" role="group" aria-label="${trackKey==="agent" ? "Agent" : "Policy"} ranking along the Score orbit" aria-describedby="moonshot-plot-desc"><defs><marker id="score-arrow" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M1 1 L6 4 L1 7" fill="none" stroke="#916b32" stroke-width="1.3" stroke-linecap="round"/></marker><linearGradient id="moonshot-trail" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#bf9143"/><stop offset="1" stop-color="#956326"/></linearGradient></defs><path class="moonshot-score-axis" d="M ${start.x} ${start.y} L ${end.x} ${end.y}" marker-end="url(#score-arrow)"/>${flight}${links}<g class="moonshot-score-ticks">${ticks}</g>${scaleBracket}<text class="moonshot-score-axis-label" x="${zeroTick.x-16}" y="${zeroTick.y}" text-anchor="end">Score</text>${ship}<g class="moonshot-points">${markers}</g>${moonTarget}<g class="moonshot-labels">${callouts}</g>${points.length?"":'<text class="moonshot-chart-empty" x="600" y="340">No complete Score results.</text>'}</svg>`;
  }
  function inspect(id){
    activeId=id;
    root.classList?.toggle("is-inspecting",!!id);
    root.querySelectorAll('[data-plot-policy]').forEach(el=>{
      el.classList.toggle("is-active",el.dataset.plotPolicy===id);
      if(el.dataset.plotPolicy===id&&el.classList.contains("moonshot-point"))el.parentNode.appendChild(el);
    });
    root.querySelectorAll('[data-link-policy]').forEach(el=>el.classList.toggle("is-active",el.dataset.linkPolicy===id));
    const e=current?.plotted.find(e=>e.policy.id===id),tooltip=$("moonshot-inspector");tooltip.hidden=!e;
    if(!e)return;
    tooltip.innerHTML=`<a href="${esc(e.policy.modelUrl)}" target="_blank" rel="noopener noreferrer">${esc(title(e.policy))} ↗</a><dl><div><dt>Score</dt><dd>${fixed(e.score)}</dd></div><div><dt>SR</dt><dd>${percent(e.sr)}</dd></div><div><dt>LSCR</dt><dd>${percent(e.lscr)}</dd></div><div><dt>Eff.</dt><dd>${ratio(e.efficiency)}</dd></div></dl>`;
    const viewport=($("moonshot-chart").getBoundingClientRect?.().width||frame.width)/frame.width,rect=tooltip.getBoundingClientRect?.(),w=(rect?.width||190)/viewport,h=(rect?.height||82)/viewport;
    const box=geometry.labels.find(p=>p.policy.id===id)?.box||{...start,w:0,h:0};
    let best=null;
    for(let y=12;y+h<frame.height-12;y+=20)for(let x=14;x+w<frame.width-14;x+=30){
      const candidate={x,y,w,h};
      if(overlap(candidate,pad(geometry.moonCaption,5)))continue;
      if(geometry.rocket&&overlap(candidate,pad(geometry.rocket.box,12/viewport)))continue;
      const cost=(x-box.x)**2+(y-box.y)**2+geometry.labels.reduce((sum,p)=>sum+overlap(candidate,pad(p.box,5))*10000,0);
      if(!best||cost<best.cost)best={...candidate,cost};
    }
    if(!best){tooltip.hidden=true;return;}
    tooltip.style.left=`${best.x/frame.width*100}%`;tooltip.style.top=`${best.y/frame.height*100}%`;
  }
  function inspectTarget(target){
    const p=target.closest('[data-plot-policy]');
    if(p){if(p.dataset.plotPolicy!==activeId)inspect(p.dataset.plotPolicy);}
    else if(!target.closest('#moonshot-inspector'))inspect(null);
  }
  function render(group,track="policy",policyScope="all"){
    const scope=track==="agent" ? "all" : policyScope;
    if(group===groupKey&&track===trackKey&&scope===scopeKey)return;
    current=api.data(group,track,scope);groupKey=group;trackKey=track;scopeKey=scope;activeId=null;
    root.querySelectorAll("[data-moonshot-track]").forEach(button=>button.setAttribute("aria-pressed",button.dataset.moonshotTrack===track));
    root.hidden=false;
    $("moonshot-updated").innerHTML=R.overall.updated([...current.plotted,...current.unplotted].map(entry=>entry.policy));
    $("moonshot-chart").innerHTML=scene();
    const reports=[...current.unplotted].sort((a,b)=>title(a.policy).localeCompare(title(b.policy),"en",{numeric:true}));
    const unplotted=$("moonshot-unplotted");unplotted.hidden=!reports.length;
    const cards=reports.map(e=>{
      const fullOnly=e.sr===null && e.fullSr!==null,scope=fullOnly?"Full":"Mean",sr=fullOnly?e.fullSr:e.sr,lscr=fullOnly?e.fullLscr:e.lscr;
      const details=[variantLabel(e.policy),inputLabel(e.policy)].filter(Boolean).join(" · ");
      return `<article class="moonshot-incomplete" data-report-policy="${esc(e.policy.id)}" aria-label="${esc(title(e.policy))}"><img src="${esc(e.policy.logoPath)}" alt="" width="32" height="32"><a href="${esc(e.policy.modelUrl)}" target="_blank" rel="noopener noreferrer">${esc(R.policyName(e.policy))} <span class="incomplete-variant">${esc(details)}</span></a><div class="incomplete-metrics"><span class="incomplete-value">${scope} SR<strong>${percent(sr)}</strong></span>${lscr!==null?`<span class="incomplete-value">${scope} LSCR<strong>${percent(lscr)}</strong></span>`:""}</div></article>`;
    }).join("");
    unplotted.innerHTML=`<div class="moonshot-unplotted-intro"><h3>Unranked reports</h3><p>Score: NR</p></div><div class="moonshot-unplotted-models">${cards}</div>`;
    $("moonshot-coverage").textContent=`${current.plotted.length} ranked · ${current.totalTasks} tasks`;
    inspect(null);
  }
  root.addEventListener("pointerover",e=>inspectTarget(e.target));
  root.addEventListener("pointerleave",()=>inspect(null));
  root.addEventListener("focusin",e=>inspectTarget(e.target));
  root.addEventListener("focusout",e=>{if(!root.contains(e.relatedTarget))inspect(null);});
  root.addEventListener("click",e=>{const p=e.target.closest('.moonshot-point');if(p)inspect(p.dataset.plotPolicy);});
  root.addEventListener("keydown",e=>{if(e.key==="Escape")inspect(null);});
  window.addEventListener?.("resize",()=>{if(groupKey){const group=groupKey;groupKey="";render(group,trackKey,scopeKey);}});
  api.render=render;api.layout=layout;
})();

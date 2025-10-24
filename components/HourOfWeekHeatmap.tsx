"use client";
import React from 'react'

export function HourOfWeekHeatmap({counts}:{counts:number[]}){
  // counts length 168
  const max = Math.max(...counts, 1);
  return (
    <div className="grid grid-cols-24 gap-0.5">
      {Array.from({length:168},(_,i)=>{
        const v = counts[i]/max; // 0..1
        const bg = `rgba(59,130,246,${Math.max(0.1, v)})`;
        const title = `h=${i%24}:00 d=${Math.floor(i/24)} val=${counts[i]}`;
        return <div key={i} title={title} style={{background:bg,width:'100%',height:14}}/>;
      })}
    </div>
  )
}

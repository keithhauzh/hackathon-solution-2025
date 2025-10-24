import React from 'react'
export function Button({children,onClick,variant='primary',className=''}:{children:React.ReactNode,onClick?:()=>void,variant?:'primary'|'ghost',className?:string}){
  const cls = variant==='primary' ? 'btn btn-primary' : 'btn';
  return <button className={`${cls} ${className}`} onClick={onClick}>{children}</button>
}

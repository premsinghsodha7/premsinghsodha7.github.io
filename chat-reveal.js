// Paint words at a bounded pace. A backlog catches up; reduced motion shows available text.
export function createWordReveal({paint,instant=()=>false,schedule=setTimeout,cancel=clearTimeout}) {
  let target='',visible='',timer,ended=false,finish,resolveFinish;
  const done=()=>{if(ended && visible===target){if(timer!==undefined)cancel(timer);timer=undefined;resolveFinish?.();resolveFinish=undefined;}};
  function tick(){
    timer=undefined;
    if(instant())visible=target;
    else {
      const remaining=target.slice(visible.length);const words=[...remaining.matchAll(/\S+\s*/gu)];
      const count=words.length>60?4:words.length>25?2:1;
      const last=words[Math.min(count,words.length)-1];if(last)visible+=remaining.slice(0,last.index+last[0].length);else visible=target;
    }
    paint(visible);done();if(visible!==target)timer=schedule(tick,24);
  }
  return {
    push(text){if(ended)return;if(!text.startsWith(target))throw Error('Changed reveal text');target=text;if(timer===undefined && visible!==target)tick();},
    finish(text){if(!text.startsWith(target))throw Error('Changed final text');target=text;ended=true;finish ||= new Promise(resolve=>{resolveFinish=resolve;});if(timer===undefined && visible!==target)tick();done();return finish;},
    flush(){if(timer!==undefined)cancel(timer);timer=undefined;visible=target;paint(visible);done();},
    stop(){if(timer!==undefined)cancel(timer);timer=undefined;ended=true;target=visible;done();}
  };
}

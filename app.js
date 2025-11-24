var editorEl=document.getElementById('code');
var highlightEl=document.getElementById('highlight');
var gutterEl=document.getElementById('gutter');
var consoleEl=document.getElementById('console');
var debugEl=document.getElementById('debug');
var statusEl=document.getElementById('status');
var stdinEl=document.getElementById('stdin');
var submitInputBtn=document.getElementById('submitInput');
var runBtn=document.getElementById('runBtn');
var stopBtn=document.getElementById('stopBtn');
var stepBtn=document.getElementById('stepBtn');
var continueBtn=document.getElementById('continueBtn');
var resetBtn=document.getElementById('resetBtn');
var sampleSelect=document.getElementById('sampleSelect');
var loadSampleBtn=document.getElementById('loadSample');
var STORAGE_KEY='bnm520_c_code';
var STORAGE_SAMPLE='bnm520_sample_id';
var runtime=null,ast=null,interp=null;
var SAMPLES=[
  {id:'basic_io',name:'基础加法与输入',code:'int main(){\n  int a = 3;\n  int b = 4;\n  int x;\n  printf("sum=%d\n", a+b);\n  printf("请输入一个整数：\n");\n  scanf("%d", x);\n  printf("你输入了: %d\n", x);\n  return 0;\n}\n'},
  {id:'for_sum',name:'for循环求和',code:'int main(){\n  int n = 5;\n  int s = 0;\n  for(int i = 1; i <= n; i = i + 1){\n    s = s + i;\n  }\n  printf("sum=%d\n", s);\n  return 0;\n}\n'},
  {id:'while_count',name:'while计数',code:'int main(){\n  int i = 1;\n  while(i <= 5){\n    printf("i=%d\n", i);\n    i = i + 1;\n  }\n  return 0;\n}\n'},
  {id:'func_square',name:'函数平方',code:'void square(int x){\n  printf("%d\n", x * x);\n}\nint main(){\n  square(6);\n  return 0;\n}\n'},
  {id:'string_concat',name:'字符串拼接',code:'int main(){\n  string a = "ab";\n  string b = "cd";\n  string c = strcat(a,b);\n  printf("%s\n", c);\n  return 0;\n}\n'},
  {id:'scanf_sum',name:'输入两个数相加',code:'int main(){\n  int x; int y;\n  printf("请输入两个整数：\n");\n  scanf("%d %d", x, y);\n  printf("sum=%d\n", x + y);\n  return 0;\n}\n'},
  {id:'if_else',name:'条件判断',code:'int main(){\n  int n;\n  printf("请输入一个整数：\n");\n  scanf("%d", n);\n  if(n > 10){\n    printf("big\n");\n  } else {\n    printf("small\n");\n  }\n  return 0;\n}\n'},
  {id:'factorial',name:'阶乘(迭代)',code:'int main(){\n  int n;\n  printf("请输入n：\n");\n  scanf("%d", n);\n  int r = 1;\n  for(int i = 1; i <= n; i = i + 1){\n    r = r * i;\n  }\n  printf("fact=%d\n", r);\n  return 0;\n}\n'},
  {id:'fibonacci',name:'斐波那契(迭代)',code:'int main(){\n  int n;\n  printf("请输入n：\n");\n  scanf("%d", n);\n  int a = 0; int b = 1;\n  if(n == 0){ printf("%d\n", a); return 0; }\n  if(n == 1){ printf("%d\n", b); return 0; }\n  for(int i = 2; i <= n; i = i + 1){\n    int t = a + b;\n    a = b;\n    b = t;\n  }\n  printf("%d\n", b);\n  return 0;\n}\n'}
];
function setDefault(){var id=localStorage.getItem(STORAGE_SAMPLE)||SAMPLES[0].id;var found=SAMPLES.find(x=>x.id===id)||SAMPLES[0];return found.code}
function initSamples(){sampleSelect.innerHTML='';for(var i=0;i<SAMPLES.length;i++){var opt=document.createElement('option');opt.value=SAMPLES[i].id;opt.textContent=SAMPLES[i].name;sampleSelect.appendChild(opt)}var cur=localStorage.getItem(STORAGE_SAMPLE)||SAMPLES[0].id;sampleSelect.value=cur}
function renderGutter(){var lines=editorEl.value.split('\n');gutterEl.innerHTML='';for(var i=0;i<lines.length;i++){var d=document.createElement('div');d.className='line'+(runtime&&runtime.breaks.has(i+1)?' active':'');d.dataset.line=String(i+1);d.innerHTML='<span>'+String(i+1)+'</span><span class="bp"></span>';gutterEl.appendChild(d)}
}
function renderHighlight(){highlightEl.innerHTML=CMini.highlight(editorEl.value)}
function syncScroll(){highlightEl.scrollTop=editorEl.scrollTop;highlightEl.scrollLeft=editorEl.scrollLeft;gutterEl.scrollTop=editorEl.scrollTop}
function printConsole(){consoleEl.innerHTML='';if(!runtime)return;for(var i=0;i<runtime.console.length;i++){var item=runtime.console[i];var div=document.createElement('div');if(item.type==='err')div.className='error';if(item.type==='info')div.className='info';div.textContent=item.text;consoleEl.appendChild(div)}
  debugEl.innerHTML='';for(var j=0;j<runtime.debug.length;j++){var di=document.createElement('div');di.textContent=runtime.debug[j];debugEl.appendChild(di)}
}
function load(){initSamples();var code=localStorage.getItem(STORAGE_KEY)||setDefault();editorEl.value=code;renderHighlight();renderGutter();status('就绪')}
function save(){localStorage.setItem(STORAGE_KEY,editorEl.value)}
function status(s){statusEl.textContent=s}
function parse(){if(!runtime)runtime=new CMini.Runtime();try{var toks=CMini.tokenize(editorEl.value);var p=new CMini.Parser(toks);ast=p.parse();status('解析成功');return ast}catch(e){status('解析失败');var msg=(e&&e.message)?e.message:'语法错误';if(e&&e.line)msg+=' 行 '+e.line;runtime.err(msg);printConsole();return null}}
function setupRuntime(){runtime=new CMini.Runtime();interp=new CMini.Interpreter(ast,runtime)}
function run(){if(!runtime)runtime=new CMini.Runtime();runtime.clearAll();printConsole();var ok=parse();if(!ok)return;setupRuntime();interp.start();interp.runUntilPause();printConsole();status(runtime.paused?'断点暂停':'运行完成')}
function stop(){if(runtime){runtime.console.push({type:'info',text:'执行已停止'});printConsole();status('已停止');interp.stopped=true}}
function step(){if(!runtime||!interp)return;runtime.paused=false;try{interp.stepOnce();}catch(e){runtime.err('运行错误');}printConsole();status(runtime.paused?'断点暂停':'单步执行完成')}
function cont(){if(!runtime||!interp)return;runtime.paused=false;try{interp.runUntilPause();}catch(e){runtime.err('运行错误');}printConsole();status(runtime.paused?'断点暂停':'继续执行完成')}
function reset(){runtime=new CMini.Runtime();if(interp)interp.stopped=true;renderGutter();consoleEl.innerHTML='';debugEl.innerHTML='';status('重置完成')}
editorEl.addEventListener('input',function(){renderHighlight();renderGutter();save()});
editorEl.addEventListener('scroll',syncScroll);
gutterEl.addEventListener('click',function(e){var d=e.target.closest('.line');if(!d)return;var line=parseInt(d.dataset.line,10);if(!runtime)runtime=new CMini.Runtime();if(runtime.breaks.has(line))runtime.clearBreak(line);else runtime.pushBreak(line);renderGutter()});
submitInputBtn.addEventListener('click',function(){var v=stdinEl.value;stdinEl.value='';if(!runtime)runtime=new CMini.Runtime();runtime.inputQueue.push(v);if(runtime.waitingInput&&interp){var fmt=runtime.waitingInput.fmt;var names=runtime.waitingInput.names;interp.global.funcs['scanf'].apply(null,[fmt].concat(names));runtime.waitingInput=null;runtime.paused=false;cont()}else{if(interp){cont()}}});
stdinEl.addEventListener('keydown',function(e){if(e.key==='Enter'){submitInputBtn.click()}});
runBtn.addEventListener('click',run);
stopBtn.addEventListener('click',stop);
stepBtn.addEventListener('click',step);
continueBtn.addEventListener('click',cont);
resetBtn.addEventListener('click',reset);
loadSampleBtn.addEventListener('click',function(){var id=sampleSelect.value;localStorage.setItem(STORAGE_SAMPLE,id);var found=SAMPLES.find(x=>x.id===id)||SAMPLES[0];editorEl.value=found.code;renderHighlight();renderGutter();save();status('示例已加载')});
load();

function runCase(name, code, inputs, expectOut){var rt=new CMini.Runtime();var toks=CMini.tokenize(code);var p=new CMini.Parser(toks);var ast=p.parse();var it=new CMini.Interpreter(ast,rt);it.start();if(inputs&&inputs.length){for(var i=0;i<inputs.length;i++){rt.inputQueue.push(inputs[i])}}
  it.runUntilPause();var out=rt.console.filter(x=>x.type==='out').map(x=>x.text).join('\n');var ok=expectOut.test?expectOut.test(out):out.indexOf(expectOut)>=0;var div=document.createElement('div');div.className='case';div.innerHTML='<b>'+name+'</b><br/>'+(ok?'<span class="pass">PASS</span>':'<span class="fail">FAIL</span>')+'<pre>'+out+'</pre>';document.getElementById('results').appendChild(div)}
var code1='int main(){ int a=1; int b=2; printf("%d\n", a+b); return 0; }';
runCase('加法', code1, [], '3');
var code2='int main(){ int n; scanf("%d", n); if(n>10){ printf("big\n"); } else { printf("small\n"); } return 0; }';
runCase('条件', code2, ['12'], 'big');
var code3='int main(){ int s=0; for(int i=1; i<=5; i=i+1){ s=s+i; } printf("%d\n", s); return 0; }';
runCase('for循环', code3, [], '15');
var code4='int main(){ string a="ab"; string b="cd"; printf("%s\n", strcat(a,b)); return 0; }';
runCase('字符串拼接', code4, [], 'abcd');
var code5='void f(int x){ printf("%d\n", x*x); } int main(){ f(6); return 0; }';
runCase('函数调用', code5, [], '36');

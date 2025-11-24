;(function(global){
  function createTokenizer(input){
    var i=0,len=input.length,line=1,col=1;var tokens=[];var kw={if:1,else:1,while:1,for:1,return:1,int:1,double:1,string:1,void:1};
    function push(type,value,start,end){tokens.push({type:type,value:value,start:start,end:end,line:line});}
    while(i<len){var c=input[i];if(c==='\n'){i++;line++;col=1;continue;}if(/\s/.test(c)){i++;col++;continue;}var start=i;var ch=c;
      if(/[A-Za-z_]/.test(ch)){var s='';while(i<len&&/[A-Za-z0-9_]/.test(input[i])){s+=input[i];i++;col++;}var t=kw[s]? (s==='int'||s==='double'||s==='string'||s==='void'?'type':'kw') : 'ident';push(t,s,start,i);continue;}
      if(/[0-9]/.test(ch)){var s='';while(i<len&&/[0-9]/.test(input[i])){s+=input[i];i++;col++;}if(input[i]==='.'&&/[0-9]/.test(input[i+1])){s+=input[i];i++;col++;while(i<len&&/[0-9]/.test(input[i])){s+=input[i];i++;col++;}}push('num',s,start,i);continue;}
      if(ch==='"'){var s='';i++;col++;while(i<len&&input[i]!=='"'){if(input[i]==='\\'&&i+1<len){s+=input[i];i++;col++;s+=input[i];i++;col++;}else{if(input[i]==='\n'){line++;col=1}else{col++}s+=input[i];i++;}}i++;col++;push('str',s,start,i);continue;}
      var two=input.slice(i,i+2);if(two==='=='||two==='!='||two==='>='||two==='<='){push('op',two,i,i+2);i+=2;col+=2;continue;}
      if(ch==='+'||ch==='-'||ch==='*'||ch==='/'||ch==='%'||ch==='>'||ch==='<'||ch==='='){push('op',ch,start,++i);col++;continue;}
      if(ch==='('||ch===')'||ch==='{'||ch==='}'||ch===';'||ch===','||ch==='['||ch===']'){push('punc',ch,start,++i);col++;continue;}
      push('unknown',ch,start,++i);col++;}
    return tokens;
  }
  function Parser(tokens){this.t=tokens;this.i=0;}
  Parser.prototype.peek=function(){return this.t[this.i]||null}
  Parser.prototype.next=function(){return this.t[this.i++]||null}
  Parser.prototype.expect=function(type,val){var tok=this.next();if(!tok||tok.type!==type||(val!==undefined&&tok.value!==val))throw {message:'语法错误',line:tok?tok.line:0};return tok}
  Parser.prototype.parse=function(){var decls=[];while(this.peek()){decls.push(this.parseDeclOrStmt());}return {type:'Program',body:decls}}
  Parser.prototype.parseDeclOrStmt=function(){var p=this.peek();if(!p)return null; if(p.type==='type'){return this.parseDeclOrFunc()} return this.parseStmt()}
  Parser.prototype.parseDeclOrFunc=function(){var typeTok=this.expect('type');var type=typeTok.value;var nameTok=this.expect('ident');var name=nameTok.value;var next=this.peek();if(next&&next.type==='punc'&&next.value==='('){this.expect('punc','(');var params=[];if(!(this.peek().type==='punc'&&this.peek().value===')')){while(true){var pt=this.expect('type').value;var pn=this.expect('ident').value;params.push({type:pt,name:pn});var c=this.peek();if(c.type==='punc'&&c.value===','){this.next();continue}break}}this.expect('punc',')');var body=this.parseBlock();return {type:'FunctionDecl',ret:type,name:name,params:params,body:body}}
    var init=null;var pe=this.peek();if(pe&&pe.type==='op'&&pe.value==='='){this.next();init=this.parseExpr()}this.expect('punc',';');return {type:'VarDecl',vtype:type,name:name,init:init,line:typeTok.line}
  }
  Parser.prototype.parseBlock=function(){this.expect('punc','{');var stmts=[];while(!(this.peek().type==='punc'&&this.peek().value==='}')){stmts.push(this.parseDeclOrStmt());}this.expect('punc','}');return {type:'Block',body:stmts}}
  Parser.prototype.parseStmt=function(){var p=this.peek();if(p.type==='kw'&&p.value==='if'){this.next();this.expect('punc','(');var test=this.parseExpr();this.expect('punc',')');var cons=this.parseStmt();var alt=null;var e=this.peek();if(e&&e.type==='kw'&&e.value==='else'){this.next();alt=this.parseStmt()}return {type:'If',test:test,cons:cons,alt:alt,line:p.line}}
    if(p.type==='kw'&&p.value==='while'){this.next();this.expect('punc','(');var test=this.parseExpr();this.expect('punc',')');var body=this.parseStmt();return {type:'While',test:test,body:body,line:p.line}}
    if(p.type==='kw'&&p.value==='for'){this.next();this.expect('punc','(');var init=null,cond=null,post=null; if(!(this.peek().type==='punc'&&this.peek().value===';')){ if(this.peek().type==='type'){init=this.parseVarDeclNoSemi()} else {init=this.parseExpr()} } this.expect('punc',';'); if(!(this.peek().type==='punc'&&this.peek().value===';')){cond=this.parseExpr()} this.expect('punc',';'); if(!(this.peek().type==='punc'&&this.peek().value===')')){post=this.parseExpr()} this.expect('punc',')'); var body=this.parseStmt(); return {type:'For',init:init,cond:cond,post:post,body:body,line:p.line}}
    if(p.type==='punc'&&p.value==='{' ){return this.parseBlock()}
    if(p.type==='kw'&&p.value==='return'){this.next();var v=null; if(!(this.peek().type==='punc'&&this.peek().value===';')){v=this.parseExpr()} this.expect('punc',';'); return {type:'Return',arg:v,line:p.line}}
    var s=this.parseExpr();this.expect('punc',';');return {type:'ExprStmt',expr:s,line:p.line}
  }
  Parser.prototype.parseVarDeclNoSemi=function(){var typeTok=this.expect('type');var nTok=this.expect('ident');var init=null;var pe=this.peek();if(pe.type==='op'&&pe.value==='='){this.next();init=this.parseExpr()}return {type:'VarDecl',vtype:typeTok.value,name:nTok.value,init:init,line:typeTok.line}}
  Parser.prototype.parseExpr=function(){return this.parseAssign()}
  Parser.prototype.parseAssign=function(){var e=this.parseLogical();var p=this.peek();if(p&&p.type==='op'&&p.value==='='){this.next();var r=this.parseAssign();return {type:'Assign',left:e,right:r,line:p.line}}return e}
  Parser.prototype.parseLogical=function(){var e=this.parseEquality();while(this.peek()&&this.peek().type==='op'&&(this.peek().value==='>'||this.peek().value==='<'||this.peek().value==='>='||this.peek().value==='<=')){var op=this.next().value;var r=this.parseEquality();e={type:'Binary',op:op,left:e,right:r,line:this.peek()?this.peek().line:0}}return e}
  Parser.prototype.parseEquality=function(){var e=this.parseAdd();while(this.peek()&&this.peek().type==='op'&&(this.peek().value==='=='||this.peek().value==='!=')){var op=this.next().value;var r=this.parseAdd();e={type:'Binary',op:op,left:e,right:r,line:this.peek()?this.peek().line:0}}return e}
  Parser.prototype.parseAdd=function(){var e=this.parseMul();while(this.peek()&&this.peek().type==='op'&&(this.peek().value==='+'||this.peek().value==='-')){var op=this.next().value;var r=this.parseMul();e={type:'Binary',op:op,left:e,right:r}}return e}
  Parser.prototype.parseMul=function(){var e=this.parseUnary();while(this.peek()&&this.peek().type==='op'&&(this.peek().value==='*'||this.peek().value==='/'||this.peek().value==='%' )){var op=this.next().value;var r=this.parseUnary();e={type:'Binary',op:op,left:e,right:r}}return e}
  Parser.prototype.parseUnary=function(){var p=this.peek();if(p&&p.type==='op'&&p.value==='-'){this.next();var e=this.parseUnary();return {type:'Unary',op:'-',arg:e}}return this.parsePrimary()}
  Parser.prototype.parsePrimary=function(){var p=this.peek();if(p.type==='num'){this.next();return {type:'Num',value:parseFloat(p.value)}} if(p.type==='str'){this.next();return {type:'Str',value:p.value}} if(p.type==='ident'){var id=this.next().value;var next=this.peek();if(next&&next.type==='punc'&&next.value==='('){this.next();var args=[];if(!(this.peek().type==='punc'&&this.peek().value===')')){while(true){args.push(this.parseExpr());var c=this.peek();if(c.type==='punc'&&c.value===','){this.next();continue}break}}this.expect('punc',')');return {type:'Call',callee:id,args:args}}return {type:'Var',name:id}}
    if(p.type==='punc'&&p.value==='('){this.next();var e=this.parseExpr();this.expect('punc',')');return e}
    throw {message:'表达式错误',line:p?p.line:0}
  }
  function Runtime(){this.console=[];this.debug=[];this.inputQueue=[];this.breaks=new Set();this.paused=false;this.waitingInput=null;}
  Runtime.prototype.log=function(s){this.console.push({type:'out',text:String(s)})}
  Runtime.prototype.err=function(s){this.console.push({type:'err',text:String(s)})}
  Runtime.prototype.info=function(s){this.console.push({type:'info',text:String(s)})}
  Runtime.prototype.pushBreak=function(line){this.breaks.add(line)}
  Runtime.prototype.clearBreak=function(line){this.breaks.delete(line)}
  Runtime.prototype.clearAll=function(){this.console=[];this.debug=[]}
  function Env(parent){this.vars=Object.create(null);this.funcs=Object.create(null);this.parent=parent}
  Env.prototype.get=function(name){var e=this;while(e){if(name in e.vars)return e.vars[name];e=e.parent}return undefined}
  Env.prototype.set=function(name,val){var e=this;while(e){if(name in e.vars){e.vars[name]=val;return}e=e.parent}this.vars[name]=val}
  function Interpreter(ast,rt){this.ast=ast;this.rt=rt;this.global=new Env(null);this.stack=[];this.stopped=false}
  Interpreter.prototype.installBuiltins=function(){var self=this;function def(name,fn){self.global.funcs[name]=fn}
    def('printf',function(){var fmt=arguments[0];var rest=[].slice.call(arguments,1);var out='';var i=0;var j=0;while(i<fmt.length){var ch=fmt[i];if(ch==='%'&&i+1<fmt.length){var spec=fmt[i+1];i+=2;var v=rest[j++];if(spec==='d')out+=parseInt(v);else if(spec==='f')out+=Number(v);else if(spec==='s')out+=String(v);else out+='%'+spec;continue}out+=ch;i++}self.rt.log(out)});
    def('scanf',function(){var fmt=arguments[0];var names=[].slice.call(arguments,1);if(self.rt.inputQueue.length===0){self.rt.waitingInput={fmt:fmt,names:names};self.rt.info('输入已挂起，提供一行后继续');self.rt.paused=true;return}
      var line=self.rt.inputQueue.shift();var parts=line.trim().split(/\s+/);var specs=[];for(var k=0;k<fmt.length;k++){if(fmt[k]==='%'&&k+1<fmt.length){specs.push(fmt[k+1]);k++}}
      for(var s=0;s<names.length;s++){var n=names[s];var spec=specs[s]||'s';var raw=parts[s]||'';var v=raw; if(spec==='d')v=parseInt(raw); if(spec==='f')v=parseFloat(raw); self.currentEnv().set(n,v)}
    });
    def('strlen',function(s){return String(s).length});
    def('strcmp',function(a,b){a=String(a);b=String(b);return a===b?0:(a<b?-1:1)});
    def('strcat',function(a,b){return String(a)+String(b)});
  }
  Interpreter.prototype.findMain=function(){for(var i=0;i<this.ast.body.length;i++){var n=this.ast.body[i];if(n.type==='FunctionDecl'&&n.name==='main')return n}return null}
  Interpreter.prototype.currentEnv=function(){var top=this.stack[this.stack.length-1];return top?top.env:this.global}
  Interpreter.prototype.start=function(){this.installBuiltins();var main=this.findMain();if(!main){this.rt.err('未找到 main 函数');return}for(var j=0;j<this.ast.body.length;j++){var n=this.ast.body[j];if(n.type==='VarDecl'){this.global.set(n.name,n.init?this.evalExpr(n.init,this.global):undefined)} if(n.type==='FunctionDecl'&&n!==main){var def=n;var self=this;this.global.funcs[def.name]=function(){var args=Array.prototype.slice.call(arguments);var env=new Env(self.global);for(var i=0;i<def.params.length;i++){env.vars[def.params[i].name]=args[i]}var saved=self.stack.slice();self.stack.push({type:'block',env:env,stmts:def.body.body,index:0});self.runUntilPause();var ret=self._lastReturn;self._lastReturn=undefined;self.stack=saved;return ret}}
    }
    var env=new Env(this.global);for(var i=0;i<main.params.length;i++){env.vars[main.params[i].name]=undefined}this.stack.push({type:'block',env:env,stmts:main.body.body,index:0})}
  Interpreter.prototype.runUntilPause=function(){while(!this.rt.paused&&!this.stopped&&this.stack.length>0){this.runStep()}}
  Interpreter.prototype.stepOnce=function(){this.rt.paused=false;this.runStep();this.rt.paused=true}
  Interpreter.prototype.runStep=function(){var f=this.stack[this.stack.length-1];if(!f)return; if(f.type==='block'){if(f.index>=f.stmts.length){this.stack.pop();return}var s=f.stmts[f.index];this.rt.debug.push('执行行 '+(s.line||0));if(this.rt.breaks.has(s.line)){this.rt.info('断点暂停于行 '+s.line);this.rt.paused=true;return}var r=this.execStmt(s,f.env);if(r&&r.__ret){this._lastReturn=r.value;this.stack=[];return}if(r&&r.stay){return} if(r&&r.advance){f.index++;return}f.index++}}
  Interpreter.prototype.evalExpr=function(node,env){var t=node.type; if(t==='Num')return node.value; if(t==='Str')return node.value; if(t==='Var'){return env.get(node.name)} if(t==='Unary'){var v=this.evalExpr(node.arg,env); if(node.op==='-')return -v} if(t==='Binary'){var a=this.evalExpr(node.left,env),b=this.evalExpr(node.right,env);var op=node.op; if(op==='+')return a+b; if(op==='-')return a-b; if(op==='*')return a*b; if(op==='/')return a/b; if(op==='%')return a%b; if(op==='==')return a==b; if(op==='!=')return a!=b; if(op==='>')return a>b; if(op==='>=')return a>=b; if(op=== '<')return a<b; if(op==='<=')return a<=b} if(t==='Call'){if(node.callee==='scanf'){var fmt=this.evalExpr(node.args[0],env);var names=[];for(var i=1;i<node.args.length;i++){var a=node.args[i];if(a.type==='Var'){names.push(a.name)}else{throw {message:'scanf 仅支持变量名',line:0}}}var fn=this.global.funcs['scanf'];return fn.apply(null,[fmt].concat(names))}var fn=env.funcs[node.callee]||this.global.funcs[node.callee];var args=[];for(var i=0;i<node.args.length;i++){args.push(this.evalExpr(node.args[i],env))}if(!fn)throw {message:'未定义函数 '+node.callee,line:0};var saved=this.stack.slice();var ret=fn.apply(null,args);this.stack=saved;return ret} if(t==='Assign'){if(node.left.type!=='Var')throw {message:'左值错误',line:0};var v=this.evalExpr(node.right,env);env.set(node.left.name,v);return v}
    return undefined}
  Interpreter.prototype.execStmt=function(s,env){if(s.type==='VarDecl'){env.vars[s.name]=s.init?this.evalExpr(s.init,env):undefined;return}
    if(s.type==='ExprStmt'){this.evalExpr(s.expr,env);return}
    if(s.type==='Return'){var v=s.arg?this.evalExpr(s.arg,env):undefined;return {__ret:true,value:v}}
    if(s.type==='If'){var t=this.evalExpr(s.test,env);var node=t?s.cons:s.alt;if(!node)return; if(node.type==='Block'){this.stack.push({type:'block',env:new Env(env),stmts:node.body,index:0});return} else {this.stack.push({type:'block',env:new Env(env),stmts:[node],index:0});return}}
    if(s.type==='While'){var test=this.evalExpr(s.test,env);if(test){var stmts=s.body.type==='Block'?s.body.body:[s.body];this.stack.push({type:'block',env:new Env(env),stmts:stmts,index:0});return {stay:true}}else{return {advance:true}}}
    if(s.type==='For'){if(!s._initDone){if(s.init){if(s.init.type==='VarDecl'){env.vars[s.init.name]=s.init.init?this.evalExpr(s.init.init,env):undefined}else{this.evalExpr(s.init,env)}}s._initDone=true}var ok=s.cond?this.evalExpr(s.cond,env):true;if(ok){var stmts=[];if(s.body.type==='Block'){for(var i=0;i<s.body.body.length;i++){stmts.push(s.body.body[i])}}else{stmts.push(s.body)}if(s.post)stmts.push({type:'ExprStmt',expr:s.post,line:s.line});this.stack.push({type:'block',env:new Env(env),stmts:stmts,index:0});return {stay:true}}else{return {advance:true}}}
    if(s.type==='Block'){this.stack.push({type:'block',env:new Env(env),stmts:s.body,index:0});return}
    return}
  function highlight(code){var t=createTokenizer(code);var out='';var prev=0;for(var i=0;i<t.length;i++){var tok=t[i];out+=escapeHtml(code.slice(prev,tok.start));var cls='tok-'+(tok.type==='kw'?'key':tok.type);var val=code.slice(tok.start,tok.end);out+= '<span class="'+cls+'">'+escapeHtml(val)+'</span>';prev=tok.end}out+=escapeHtml(code.slice(prev));return out}
  function escapeHtml(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
  global.CMini={tokenize:createTokenizer,Parser:Parser,Interpreter:Interpreter,Runtime:Runtime,highlight:highlight}
})(this);

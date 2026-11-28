const { equal } = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const sourcePath = path.join(__dirname, '../src/features/auth/studentEmail.ts');
const source = readFileSync(sourcePath, 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
  },
}).outputText;
const studentEmailModule = new Module(sourcePath, module);
studentEmailModule.filename = sourcePath;
studentEmailModule.paths = Module._nodeModulePaths(path.dirname(sourcePath));
studentEmailModule._compile(compiled, `${sourcePath}.js`);
const { isFastIslamabadStudentEmail } = studentEmailModule.exports;

test('student email eligibility accepts the exact Islamabad domain', () => {
  equal(isFastIslamabadStudentEmail('student@isb.nu.edu.pk'), true);
  equal(isFastIslamabadStudentEmail(' Student@ISB.NU.EDU.PK '), true);
});

test('student email eligibility rejects other or deceptive domains', () => {
  equal(isFastIslamabadStudentEmail('student@lhr.nu.edu.pk'), false);
  equal(isFastIslamabadStudentEmail('student@nu.edu.pk'), false);
  equal(isFastIslamabadStudentEmail('student@isb.nu.edu.pk.example'), false);
  equal(isFastIslamabadStudentEmail(null), false);
});

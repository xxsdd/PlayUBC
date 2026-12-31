import test from 'node:test';
import assert from 'node:assert/strict';
import {gameDocument} from '../build.cjs';
import {externalizeTouchArt} from './build.cjs';

test('the phone controls keep one embedded WebP offline and request one cached sheet on Pages',()=>{
  // Exercise the minified host without loading the full campus or its audio.
  const {game}=gameDocument('',()=>'<script></script>');
  const saved=[];
  const hosted=externalizeTouchArt(game,(data,ext)=>{
    saved.push({data,ext});
    return '/game/sheet.'+ext;
  });
  assert.equal(saved.length,1);
  const [{data,ext}]=saved;
  assert.equal(ext,'webp');
  assert.equal(data.toString('ascii',0,4),'RIFF');
  assert.equal(data.toString('ascii',8,12),'WEBP');
  assert.equal(data.readUInt32LE(4)+8,data.length);
  assert.ok(game.includes('--moon-sheet:url(data:image/webp;base64,'));
  assert.ok(hosted.includes('--moon-sheet:url(/game/sheet.webp)'));
  assert.equal(hosted.replace('/game/sheet.webp','data:image/webp;base64,'+data.toString('base64')),game);
  assert.equal(externalizeTouchArt(hosted,()=>assert.fail('wrote the sheet twice')),hosted);
});

test('other inline assets and legacy hosts remain unchanged',()=>{
  const html='<style>.x{background:url(data:image/webp;base64,YQ==)}</style>';
  assert.equal(externalizeTouchArt(html,()=>assert.fail('unrelated image')),html);
});

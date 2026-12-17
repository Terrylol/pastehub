import {it,expect,vi,beforeEach,afterEach} from 'vitest'
import type {Router} from 'vue-router'
beforeEach(()=>{vi.resetModules();localStorage.clear();sessionStorage.clear();vi.useFakeTimers();vi.stubGlobal('fetch',vi.fn().mockResolvedValue({}));vi.stubGlobal('navigator',{languages:['en'],userAgent:'test'})})
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals()})
async function start(){const mod=await import('../src/metrics');let view=()=>{};mod.track({afterEach(fn:()=>void){view=fn}} as unknown as Router);view();return {mod,view}}
it('counts by default without a persistent ID and honors withdrawal',async()=>{const {mod,view}=await start();expect(fetch).toHaveBeenCalledTimes(1);expect(localStorage.getItem('ph:visitor')).toBeNull();expect(sessionStorage.getItem('ph:visitor')).toBeTruthy();mod.consent(false);view();expect(fetch).toHaveBeenCalledTimes(1);expect(sessionStorage.getItem('ph:visitor')).toBeNull()})
it.each(['dnt','gpc','optout'])('respects %s',async mode=>{if(mode==='optout')localStorage.setItem('ph:analytics','no');else vi.stubGlobal('navigator',{languages:['en'],userAgent:'test',doNotTrack:mode==='dnt'?'1':'0',globalPrivacyControl:mode==='gpc'});await start();expect(fetch).not.toHaveBeenCalled()})

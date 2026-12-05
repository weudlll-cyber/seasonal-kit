/**
 * @file   src/testing/compareReal.ts
 * @brief  The real shell and git behind `sk-compare`, and the stop that ends only what it started
 *         (K140).
 *
 * Responsibility: `realDeps(say)` is the command's `Deps` on the real machine: git by
 *                 `spawnSync`, a shell command by `spawn` (its output is the user's, its exit code
 *                 the answer); `stopStarted()` ends the process trees this tool started, and no
 *                 others (a Windows `taskkill /T`, a process group elsewhere). Split out of
 *                 `compareCommand.ts` in v0.53.0 for its size.
 * Depends on:     ./compareCommand (types), ./compareFolder; node:child_process
 * Source:         new in the kit (K140).
 */
import { spawn, spawnSync } from 'node:child_process';
import { defaultPlaces } from './compareFolder.js';
// The processes this tool started, so a stop ends those and no others.
const started = new Set();
// A shell command is a tree (the shell, then what it runs): the whole tree is stopped, never more.
function killTree(child) {
    const pid = child.pid;
    if (pid === undefined)
        return;
    if (process.platform === 'win32') {
        spawnSync('taskkill', ['/pid', String(pid), '/T', '/F'], { stdio: 'ignore' });
    }
    else {
        // Started as a group of its own (below), so the group is the tree.
        process.kill(-pid, 'SIGTERM');
    }
}
export function stopStarted() {
    for (const child of started)
        killTree(child);
    started.clear();
}
export function realDeps(say) {
    return {
        places: defaultPlaces(),
        say,
        git: (args, cwd) => {
            const done = spawnSync('git', [...args], { cwd, encoding: 'utf8' });
            if (done.status !== 0) {
                throw new Error(`git ${args[0] ?? ''} failed: ${(done.stderr || done.error?.message || '').split('\n')[0] ?? ''}`);
            }
            return done.stdout;
        },
        exec: (command, cwd, env) => new Promise((done) => {
            const child = spawn(command, {
                cwd,
                env: { ...process.env, ...env },
                shell: true,
                stdio: 'inherit',
                detached: process.platform !== 'win32',
            });
            started.add(child);
            child.on('close', (code) => {
                started.delete(child);
                done(code ?? 1);
            });
            child.on('error', () => {
                started.delete(child);
                done(1);
            });
        }),
    };
}

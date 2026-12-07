import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

export async function runReleaseJourney(page, request) {
  async function call(path, method = 'GET', body, expected = 200) {
    const result = await request(page, '/bff' + path, method, body);
    assert.equal(result.status, expected, `${method} ${path.split('?')[0]}`);
    return result.body;
  }

  const task = await call('/tasks', 'POST', { title: 'Entrega sintética' }, 201);
  const subtask = await call(`/tasks/${task.id}/subtasks`, 'POST', { title: 'Revisar rascunho' }, 201);
  const habit = await call('/habits', 'POST', {
    name: 'Ler dez minutos', startDate: '2026-01-01', weekdays: [0, 1, 2, 3, 4, 5, 6],
  }, 201);
  const goal = await call('/goals', 'POST', { title: 'Revisão bibliográfica sintética' }, 201);
  const linked = await call(`/goals/${goal.id}/milestones`, 'POST', { title: 'Revisar', taskId: task.id }, 201);
  assert.ok(linked.milestones.some(row => row.taskId === task.id));

  const startsAt = new Date(Date.now() + 900_000).toISOString();
  const endsAt = new Date(Date.now() + 1_800_000).toISOString();
  const event = await call('/events', 'POST', { title: 'Reunião sintética', startsAt, endsAt }, 201);
  const block = await call('/calendar/entries', 'POST', { taskId: task.id, startsAt, endsAt }, 201);
  assert.equal(block.taskId, task.id);

  const session = await call('/focus/sessions', 'POST', { phase: 'FOCUS', plannedSeconds: 60, taskId: task.id, subtaskId: subtask.id }, 201);
  const path = `/focus/sessions/${session.id}`;
  assert.equal((await call(path + '/resume', 'PATCH')).status, 'RUNNING');
  assert.equal((await call(path + '/pause', 'PATCH')).status, 'PAUSED');
  await page.reload();
  assert.equal((await call('/focus/active', 'POST')).subtaskId, subtask.id);
  await call(path + '/resume', 'PATCH');
  for (let elapsed = 0; elapsed < 64; elapsed += 8) {
    await delay(8000);
    await call('/tasks');
  }
  assert.equal((await call(path + '/complete', 'PATCH')).status, 'COMPLETED');
  assert.ok((await call('/focus/sessions')).some(row => row.id === session.id));
  assert.ok((await call('/gamification/experience')).some(row => row.sourceKey === `focus:${session.id}`));

  const taskPath = `/tasks/${task.id}`;
  await call(`${taskPath}/subtasks/${subtask.id}`, 'PATCH', { completed: true });
  await call(taskPath + '/complete', 'PATCH', { completed: true });
  assert.ok((await call('/tasks?history=completed')).some(row => row.id === task.id));
  assert.ok((await call('/gamification/experience')).some(row => row.sourceKey === `task:${task.id}`));
  await call(taskPath + '/complete', 'PATCH', { completed: false });
  assert.ok(!(await call('/gamification/experience')).some(row => row.sourceKey === `task:${task.id}`));

  const updated = await call(`/events/${event.id}`, 'PATCH', { title: 'Reunião editada', revision: event.revision });
  assert.equal(updated.title, 'Reunião editada');
  await call(`/events/${event.id}?revision=${updated.revision}`, 'DELETE');
  await call(`/events/${event.id}`, 'GET', undefined, 404);
  assert.equal((await call(`/habits/${habit.id}`)).name, habit.name);
  return task.id;
}

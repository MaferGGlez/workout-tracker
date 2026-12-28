// The pose guide pop-ups: one pose, or the whole primary series.
(function (root) {
  'use strict';
  const App = root.App;
  const Poses = root.Poses;
  const { h, btn } = App;

  function flow(name) {
    const steps = Poses.FLOWS[name];
    if (!steps) return null;
    let n = 0;
    return h('ol', { class: 'flow' }, steps.map(([art, label, breath]) => h('li', {}, Poses.draw(art),
      h('b', {}, art === 'samasthiti' ? label : `${++n}. ${label}`), h('small', {}, `Breathe ${breath}`))));
  }

  App.poseSheet = (name, fromAll) => {
    const p = Poses.info(name);
    App.openSheet(p.name, h('p', { class: 'muted' }, p.en),
      flow(name) || h('div', { class: 'posebox' }, Poses.draw(p.art)),
      h('p', {}, p.how),
      btn(fromAll ? 'Back to all poses' : 'See the whole series', () => App.seriesSheet(name), 'wide'));
  };

  App.seriesSheet = (from) => {
    App.openSheet('Primary series', Poses.SECTIONS.map(([title, names]) => [h('h3', {}, title),
      h('div', { class: 'poses' }, names.map((name) => h('button', { 'data-pose': name, onclick: () => App.poseSheet(name, true) }, Poses.draw(Poses.info(name).art), h('span', {}, name))))]));
    // Come back to where you were in the list.
    const at = from && [...document.querySelectorAll('#sheet [data-pose]')].find((el) => el.dataset.pose === from);
    if (at) at.scrollIntoView({ block: 'center' });
  };
})(window);

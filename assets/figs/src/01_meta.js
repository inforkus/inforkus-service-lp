  /* ---------- 場面の区切りと説明文 ---------- */
  var META = {
    origin: {
      type: 'scroll', still: 1,
      label: 'inforkus の名前の由来。散らばった書類の中から灯りが1枚に焦点を合わせ（Focus）、そこから道が分かれて広がり（Fork us）、道の先の灯りが戻って核になり（Info）、三つの言葉が重なって inforkus の名前になる。',
      scenes: [
        { id: 'focus', from: 0.00, to: 0.30, peak: 0.25, text: '散らばった物の中から、灯りが1枚を見つけ、枠が閉じて寄る（Focus）' },
        { id: 'fork',  from: 0.30, to: 0.55, peak: 0.50, text: '視点を引くと、その一点から道が分かれて広がる（Fork us）' },
        { id: 'info',  from: 0.55, to: 0.78, peak: 0.74, text: '道の先の灯りが戻って重なり、核になる（Info）' },
        { id: 'name',  from: 0.78, to: 1.00, peak: 0.96, text: '三つの言葉が重なり inforkus の名前になる' }
      ]
    },
    totonoeru: {
      type: 'play', duration: 9.0, loop: 4.8, still: 1,
      label: '整える。散らかった机で書類を手で1枚ずつ運んでいたところに灯りが線を引き、書類の束・表・封筒がひとつの流れにつながる。書類は線の上を運ばれて表に入り、封筒から次々に出ていく。手で運んでいたカーソルは隅で眠る。',
      scenes: [
        { id: 'mess', from: 0.00, to: 0.25, peak: 0.15, text: '散らかった机で、書類を手で1枚ずつ運んでいる' },
        { id: 'line', from: 0.25, to: 0.55, peak: 0.50, text: '灯りが線を引き、書類の束・表・封筒がつながる' },
        { id: 'flow', from: 0.55, to: 1.00, peak: 1.00, text: '書類が線の上を運ばれ、表に入り、封筒から出ていく。自動で回り続ける' }
      ]
    },
    tsutaeru: {
      type: 'play', duration: 8.0, loop: 6.0, still: 1,
      label: '伝える。絡まった糸でつながったメモがほどけて、一目で分かる図になり、そのまま動画の画面になって再生される。',
      scenes: [
        { id: 'tangle', from: 0.00, to: 0.30, peak: 0.18, text: 'メモとメモが、絡まった糸でつながっている' },
        { id: 'chart',  from: 0.30, to: 0.62, peak: 0.58, text: '糸がほどけ、一目で分かる図になる' },
        { id: 'video',  from: 0.62, to: 1.00, peak: 1.00, text: 'そのまま動画の画面になり、再生が始まる' }
      ]
    },
    todokeru: {
      type: 'play', duration: 8.0, loop: 5.0, still: 1,
      label: '届ける。散らかった机の書類がひとつのカードになり、3枚に分かれて LP・手紙・SNS の投稿に姿を変える。灯りが道を引くと、それぞれの人のランタンが順に灯り、小さなカードが届き続ける。',
      scenes: [
        { id: 'one',   from: 0.00, to: 0.36, peak: 0.34, text: '散らかった机から灯りが書類を1枚選び、ひとつのカードにする' },
        { id: 'three', from: 0.36, to: 0.66, peak: 0.64, text: 'カードが3枚に分かれ、LP・手紙・SNS の投稿に姿を変える' },
        { id: 'reach', from: 0.66, to: 1.00, peak: 1.00, text: '灯りが道を引き、それぞれの人のランタンが灯る。小さなカードが届き続ける' }
      ]
    },
    michi: {
      type: 'scroll', still: 1,
      label: '進め方。相談、ヒアリング、広げて考える、ご提案、制作、振り返りの6つの場所を、狭まったり広がったりする道でつなぎ、灯りが順に進んで、最後にランタンをともす。入口と終わりに案内役の2人が立っている。',
      scenes: [
        { id: 'soudan',    from: 0.00, to: 0.13, peak: 0.06, text: '相談：地図から灯りが降りて、道の入口がともる' },
        { id: 'hearing',   from: 0.13, to: 0.31, peak: 0.26, text: 'ヒアリング：道が狭まり、持ち寄った物がメモの行になる' },
        { id: 'fork',      from: 0.31, to: 0.49, peak: 0.40, text: '広げて考える：道が3本に分かれ、付箋が並ぶ' },
        { id: 'teian',     from: 0.49, to: 0.67, peak: 0.60, text: 'ご提案：1枚を選んで、道が1本に戻る' },
        { id: 'seisaku',   from: 0.67, to: 0.85, peak: 0.78, text: '制作：部品がはまって形になる' },
        { id: 'furikaeri', from: 0.85, to: 1.00, peak: 1.00, text: '振り返り：ランタンがともり、次の道が続く' }
      ]
    }
  };

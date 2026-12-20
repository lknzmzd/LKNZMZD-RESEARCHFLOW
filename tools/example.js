// Fictional sources for the offline demonstration only.
function exampleLibrary() {
  const projects = ['Cognitive Science', 'Design & UX', 'Sustainability', 'Machine Learning'].map(
    (name, color) => ({ name, color }),
  );
  const examples = [
    [
      'The Architecture of Human Memory',
      'Elena Brooks; Nathan Chen',
      2024,
      'Paper',
      0,
      'Journal of Cognitive Studies',
      'memory, cognition',
      [
        [
          'Remembering a place often begins with the route we took through it.',
          'Compare this with spatial recall in the interview transcripts.',
          'p. 14',
        ],
        ['Memory is reconstructed in the context of the present task.', '', 'p. 26'],
        ['', 'Map the three stages of recall for the literature review.', ''],
      ],
    ],
    [
      'Designing for Human Attention',
      'Clara Bennett',
      2023,
      'Book',
      1,
      'Studio Field Press',
      'attention, interfaces',
      [
        [
          'An interface quietly decides which questions a reader asks first.',
          'Useful for the introduction to the design chapter.',
          'p. 38',
        ],
        ['A consistent landmark can be more useful than another label.', '', 'p. 57'],
      ],
    ],
    [
      'The Hidden Benefits of Urban Green Spaces',
      'Avery Wilson; Diana Flores; Luca Bianchi',
      2025,
      'Article',
      2,
      'The Urban Review',
      'cities, wellbeing',
      [
        [
          'The shortest walk to a park was seldom the route people chose.',
          'Look at accessibility and shade along the way.',
          'Section 2',
        ],
        ['', 'Compare public space measures across the two studies.', ''],
      ],
    ],
    [
      'Neural Networks and the Science of Learning',
      'Kai Tanaka; Maya Shah; Henry Park',
      2025,
      'Paper',
      3,
      'Learning Systems',
      'networks, learning',
      [
        [
          'A model can remember examples yet miss the rule they share.',
          'Find a concise example of generalization.',
          'p. 8',
        ],
      ],
    ],
    [
      'Visual Perception in Digital Interfaces',
      'Olivia Hart',
      2022,
      'Article',
      1,
      'Interface Journal',
      'perception, design',
      [
        ['Contrast gives readers a path through a crowded page.', '', 'Introduction'],
        ['', 'Prototype the same task at three levels of contrast.', ''],
      ],
    ],
    [
      'Climate Adaptation in Coastal Landscapes',
      'Mateo Silva; Ana Santos',
      2024,
      'Paper',
      2,
      'Environment and Planning',
      'coasts, adaptation',
      [
        ['', 'Check how the authors define the study boundary.', ''],
        ['', 'Separate regional and neighborhood results.', ''],
      ],
    ],
    [
      'How We Learn to Navigate',
      'Iris Morgan',
      2021,
      'Book',
      0,
      'Northlight Books',
      'navigation, cognition',
      [['The map we remember is a map of choices.', '', 'p. 121']],
    ],
    [
      'A Field Guide to Accessible Design',
      'Noah Hart',
      2025,
      'Website',
      1,
      'Open Design Lab',
      'accessibility',
      [['', 'Include keyboard navigation in usability sessions.', '']],
    ],
    [
      'Ecology Glossary and Field Index',
      'Tessa Gray',
      2020,
      'Reference',
      2,
      'Field Notes Collective',
      'ecology',
      [],
    ],
  ];
  return {
    rev: 0,
    projects,
    sources: examples.map(([title, authors, y, type, p, venue, tags, items], i) =>
      RF.normalize({
        title,
        authors,
        year: String(y),
        type,
        project: projects[p].name,
        venue,
        tags,
        cover: i,
        created: Date.now() - i * 86400000,
        favorite: [0, 2, 4].includes(i),
        volume: type === 'Paper' ? '12' : '',
        issue: type === 'Paper' ? '3' : '',
        pages: type === 'Paper' ? '1–36' : '',
        entries: items.map(([quote, note, locator]) => ({ quote, note, locator })),
      }),
    ),
  };
}

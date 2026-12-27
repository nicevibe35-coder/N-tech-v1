-- Run after supabase-schema-and-rls.sql. Safe to re-run; lesson content is refreshed
-- from this curriculum while learner progress and attempts are left untouched.

alter table public.lessons
  add column if not exists explanation text not null default '',
  add column if not exists why_needed text not null default '',
  add column if not exists code_example text not null default '',
  add column if not exists how_used text not null default '',
  add column if not exists quiz_question text not null default '',
  add column if not exists quiz_options text[] not null default '{}',
  add column if not exists quiz_answer integer not null default 0;

alter table public.exercises
  add column if not exists is_project boolean not null default false;

insert into public.tracks (slug, title, summary, level, position, status) values
  ('web-fundamentals', 'Web Fundamentals', 'Understand how the web works, how browsers load sites, and the foundations of accessible, responsive pages.', 'beginner', 1, 'published'),
  ('html-css', 'HTML and CSS', 'Create semantic page structure, forms, accessible layouts, and responsive visual designs.', 'beginner', 2, 'published'),
  ('javascript', 'JavaScript Foundations', 'Write JavaScript from values and functions through DOM interaction, events, and asynchronous data.', 'beginner', 3, 'published')
on conflict (slug) do update set
  title = excluded.title,
  summary = excluded.summary,
  level = excluded.level,
  position = excluded.position,
  status = excluded.status;

update public.lessons l
set status = 'archived', position = l.position + 1000000
from public.tracks t
where l.track_id = t.id
  and l.status <> 'archived'
  and ((t.slug = 'html-css' and l.slug = 'styling-with-css')
    or (t.slug = 'javascript' and l.slug = 'functions'));

with curriculum(track_slug, slug, title, explanation, why_needed, code_example, how_used, quiz_question, quiz_options, quiz_answer, minutes, position) as (
  values
  ('web-fundamentals', 'how-the-web-works', 'How the web works',
   'The web connects clients (usually browsers) to servers. A browser requests a resource using a URL; the server responds with a status and data such as HTML, CSS, JavaScript, or an image.',
   'Knowing the request-and-response cycle helps you understand where a page comes from and how to diagnose loading, routing, and network problems.',
   $code$Browser --request--> Web server
Browser <--response-- HTML, CSS, JS, images$code$,
   'When a page is blank or slow, use the browser Network panel to see whether a request was sent and what response came back.',
   'Which device usually sends the first request when you open a website?',
   ARRAY['The browser (client)', 'The CSS file', 'The database editor'], 0, 8, 1),
  ('web-fundamentals', 'urls-and-http', 'URLs, HTTP, and status codes',
   'A URL identifies a resource with a scheme, host, optional path, query, and fragment. HTTP carries requests and responses. Common status codes include 200 (success), 404 (not found), and 500 (server error).',
   'URLs and status codes are the basic vocabulary for links, APIs, routing, and debugging.',
   $code$https://example.com/products?sort=recent#top
scheme: https
host: example.com
path: /products
query: sort=recent
fragment: top$code$,
   'Inspect the address bar and Network panel when a link points to the wrong place or a resource fails.',
   'What does an HTTP 404 response usually mean?',
   ARRAY['The resource was not found', 'The request succeeded', 'The browser is offline'], 0, 8, 2),
  ('web-fundamentals', 'browser-devtools', 'Browsers and developer tools',
   'Browsers parse HTML into a DOM tree, apply CSS, run JavaScript, and paint pixels. Developer tools expose the DOM, styles, console, network requests, and device previews.',
   'DevTools lets you test changes quickly and find errors without guessing.',
   $code$// In the browser console:
document.title
console.log('Inspect the Console and Network tabs')$code$,
   'Use Elements to inspect markup and computed styles, Console for errors, Network for requests, and responsive mode for viewport testing.',
   'Which DevTools panel is best for checking a failed image request?',
   ARRAY['Network', 'Elements', 'Sources only'], 0, 8, 3),
  ('web-fundamentals', 'html-css-js-roles', 'HTML, CSS, and JavaScript roles',
   'HTML describes meaning and structure, CSS controls presentation and layout, and JavaScript adds behavior. Keeping these responsibilities clear makes sites easier to change.',
   'Separating structure, presentation, and behavior improves readability, reuse, and debugging.',
   $code$<button class="primary">Save</button>
<style>.primary { color: white; }</style>
<script>console.log('button behavior goes here')</script>$code$,
   'Build the content in HTML first, style it with CSS, then add JavaScript only for interaction or dynamic data.',
   'Which technology primarily describes page structure?',
   ARRAY['HTML', 'CSS', 'JavaScript'], 0, 7, 4),
  ('web-fundamentals', 'accessibility-basics', 'Accessibility basics',
   'Accessible pages work for people using keyboards, screen readers, zoom, captions, and other assistive tools. Use semantic elements, labels, meaningful link text, and visible focus.',
   'Accessibility removes barriers, improves usability for everyone, and is part of building reliable interfaces.',
   $code$<label for="email">Email address</label>
<input id="email" type="email" autocomplete="email">
<a href="/help">Read the help guide</a>$code$,
   'Test keyboard navigation with Tab and Shift+Tab. Check that controls have labels and focus indicators remain visible.',
   'What should a form input have so its purpose is announced to assistive technology?',
   ARRAY['A programmatically associated label', 'A placeholder only', 'A colored border'], 0, 10, 5),
  ('web-fundamentals', 'responsive-web', 'Responsive web foundations',
   'Responsive design adapts a layout to available space. Use flexible widths, images that fit their container, and media queries for genuine layout changes.',
   'People visit from phones, tablets, laptops, and zoomed screens. A responsive layout keeps content readable without horizontal scrolling.',
   $code$img { max-width: 100%; height: auto; }
.layout { display: grid; grid-template-columns: 1fr; }
@media (min-width: 48rem) {
  .layout { grid-template-columns: 2fr 1fr; }
}$code$,
   'Start with a narrow layout, then add breakpoints when the content needs more columns. Test the actual content at multiple widths.',
   'What should determine a responsive breakpoint?',
   ARRAY['When the content needs a layout change', 'A popular phone model', 'A fixed list of device brands'], 0, 10, 6),

  ('html-css', 'page-structure', 'HTML document structure',
   'An HTML document starts with a doctype and contains an html element, head metadata, and a body. Headings describe the outline; the main heading should identify the page.',
   'A valid document gives browsers a predictable structure and gives assistive technology meaningful landmarks.',
   $code$<!doctype html>
<html lang="en">
  <head><meta charset="utf-8"><title>My page</title></head>
  <body><main><h1>Welcome</h1></main></body>
</html>$code$,
   'Use this document skeleton for a new page. Set the language and a useful title, and put visible page content in body.',
   'Where does visible page content belong?',
   ARRAY['body', 'head', 'title'], 0, 8, 1),
  ('html-css', 'text-links-media', 'Text, links, and images',
   'Use paragraphs for prose, headings for sections, anchors for navigation, and images for meaningful visual content. An informative image needs useful alternative text; decorative images use an empty alt attribute.',
   'Semantic text and descriptive links make content easier to scan and understand. Alt text provides the image meaning when it cannot be seen.',
   $code$<h2>Visit us</h2>
<p>We are open every weekday.</p>
<a href="/contact">Contact our team</a>
<img src="/map.png" alt="Map showing the library entrance">$code$,
   'Write link text that makes sense out of context. Describe an image’s purpose, not every visual detail.',
   'What does an empty alt attribute signal?',
   ARRAY['The image is decorative and can be skipped', 'The image failed to load', 'The image is a link'], 0, 9, 2),
  ('html-css', 'lists-and-navigation', 'Lists and navigation',
   'Use ul for an unordered group, ol when order matters, and li for each item. Put a set of site navigation links inside a nav landmark.',
   'Lists communicate relationships and grouping to browsers and assistive technology instead of relying on visual spacing.',
   $code$<nav aria-label="Main navigation">
  <ul>
    <li><a href="/">Home</a></li>
    <li><a href="/courses">Courses</a></li>
  </ul>
</nav>$code$,
   'Use lists for related navigation links, steps, and grouped content. Give multiple nav landmarks distinct accessible names.',
   'Which element represents one item inside ul or ol?',
   ARRAY['li', 'a', 'section'], 0, 8, 3),
  ('html-css', 'forms-and-inputs', 'Forms and input basics',
   'A form groups controls that collect data. Each input needs a label, a suitable type, and usually a name so its value can be submitted. Buttons should state their action.',
   'Well-built forms are easier to use on mobile, easier for assistive technology, and can use built-in browser validation.',
   $code$<form>
  <label for="name">Your name</label>
  <input id="name" name="name" autocomplete="name" required>
  <button type="submit">Join</button>
</form>$code$,
   'Choose specific input types such as email or number when appropriate. Keep instructions and errors near the control they describe.',
   'Which attribute connects a label to an input?',
   ARRAY['for matching the input id', 'href', 'target'], 0, 10, 4),
  ('html-css', 'css-rules-selectors', 'CSS rules and selectors',
   'A CSS rule has a selector and declarations. Selectors target elements, classes, or IDs; declarations pair a property with a value.',
   'Selectors let you apply consistent visual rules to the right elements without repeating inline styles.',
   $code$.notice { color: #174b35; }
#page-title { font-size: 2rem; }
p { line-height: 1.6; }$code$,
   'Prefer reusable classes for styling. Keep CSS in a stylesheet or style block rather than adding style attributes to each element.',
   'Which selector targets every element with class="notice"?',
   ARRAY['.notice', '#notice', 'notice()'], 0, 9, 5),
  ('html-css', 'cascade-specificity', 'Cascade, inheritance, and specificity',
   'When multiple CSS declarations match, the cascade considers origin, importance, specificity, and source order. Some properties inherit from ancestors; others do not.',
   'Understanding the cascade helps explain why a rule wins and prevents a pile of overrides and !important declarations.',
   $code$.card { color: #222; }
.card .title { color: #174b35; }$code$,
   'Use a small, predictable class system. Inspect computed styles to find the winning declaration before adding another override.',
   'If two equally specific rules conflict, which one normally wins?',
   ARRAY['The later rule in source order', 'The first rule', 'The longer property name'], 0, 10, 6),
  ('html-css', 'box-model', 'The box model',
   'Each element is a box made of content, padding, border, and margin. With content-box, declared width excludes padding and border. Border-box includes them.',
   'The box model explains unexpected element sizes and makes spacing and alignment more predictable.',
   $code$* { box-sizing: border-box; }
.card { width: 20rem; padding: 1rem; border: 1px solid #ccc; }$code$,
   'Use border-box as a consistent default and use padding for inside space, margin or gap for outside separation.',
   'Which box-sizing value includes padding and border in the declared width?',
   ARRAY['border-box', 'content-box', 'margin-box'], 0, 9, 7),
  ('html-css', 'flexbox-grid', 'Flexbox and Grid layouts',
   'Flexbox arranges items along one main axis. Grid places items in rows and columns. Both support alignment and spacing without floats or manual positioning.',
   'Modern layout tools adapt to content and screen size while keeping markup in a useful reading order.',
   $code$.actions { display: flex; gap: 1rem; align-items: center; }
.cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }$code$,
   'Use flex for a row of controls or a simple stack; use grid for a two-dimensional set of cards or page regions.',
   'Which layout tool is designed for rows and columns together?',
   ARRAY['CSS Grid', 'Flexbox only', 'Float'], 0, 12, 8),
  ('html-css', 'responsive-components', 'Responsive styling and components',
   'Responsive CSS combines fluid sizing, flexible layout, and media queries. Components should remain usable at narrow widths, with enough contrast and clear focus states.',
   'A component may appear in many page layouts. Responsive and accessible defaults keep it useful wherever it is reused.',
   $code$.card { padding: clamp(1rem, 3vw, 2rem); }
@media (min-width: 45rem) {
  .cards { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}$code$,
   'Build and test the narrow version first. Add a breakpoint when content no longer fits comfortably, not just for a named device.',
   'What does clamp() help create?',
   ARRAY['A value with a minimum, fluid preferred size, and maximum', 'A fixed color palette', 'A JavaScript event'], 0, 11, 9),

  ('javascript', 'values-and-types', 'Values, variables, and types',
   'JavaScript values include strings, numbers, booleans, null, undefined, objects, and arrays. Use const by default and let when a binding must be reassigned.',
   'Clear variable names and deliberate types make program state easier to reason about and prevent accidental reassignment.',
   $code$const learner = 'Ari';
let lessonsDone = 0;
const isReady = false;
console.log(`${learner} has completed ${lessonsDone} lessons`);$code$,
   'Use const for stable bindings, let for changing counters or state, and template literals to combine text with values.',
   'Which declaration should you choose when you do not plan to reassign a variable?',
   ARRAY['const', 'let', 'var always'], 0, 9, 1),
  ('javascript', 'operators-and-conditionals', 'Operators and conditionals',
   'Operators calculate values and compare them. Use strict equality (===) and if/else to choose which code runs.',
   'Conditions let an interface respond to user state and data instead of behaving the same way every time.',
   $code$const score = 82;
if (score >= 70) {
  console.log('Passed');
} else {
  console.log('Try again');
}$code$,
   'Check boundary values and keep each branch focused on one clear outcome.',
   'Which operator compares both value and type?',
   ARRAY['===', '=', '!='], 0, 9, 2),
  ('javascript', 'arrays-and-objects', 'Arrays and objects',
   'Arrays store ordered collections. Objects store named properties. Use array methods such as map and filter to transform collections without manual index bookkeeping.',
   'Most interface data is a collection of objects. These structures let you represent and update it clearly.',
   $code$const courses = [
  { title: 'HTML', minutes: 20 },
  { title: 'CSS', minutes: 30 }
];
const titles = courses.map((course) => course.title);$code$,
   'Use map to create a transformed list, filter to keep matching items, and find when you need one matching item.',
   'Which method creates a new array containing only items that pass a test?',
   ARRAY['filter', 'push', 'console'], 0, 10, 3),
  ('javascript', 'loops-and-iteration', 'Loops and iteration',
   'A loop repeats work over a collection or until a condition changes. for...of reads each array value directly, while array methods often express transformations more clearly.',
   'Iteration is useful for rendering lists, calculating totals, and processing user data.',
   $code$const names = ['Ari', 'Sam'];
for (const name of names) {
  console.log(`Hello, ${name}`);
}$code$,
   'Choose a loop or array method that matches the task. Avoid loops whose stopping condition can never become false.',
   'What does for...of provide for an array?',
   ARRAY['Each value in sequence', 'Only the array length', 'A CSS selector'], 0, 9, 4),
  ('javascript', 'functions-and-scope', 'Functions, parameters, and scope',
   'Functions package reusable behavior. Parameters receive inputs, return sends a result back, and scope determines where a variable can be accessed.',
   'Small functions make behavior testable and prevent repeated logic from drifting across a project.',
   $code$function double(number) {
  return number * 2;
}
const result = double(5);$code$,
   'Give functions one clear purpose. Return values for the caller to use; use parameters instead of relying on unrelated global variables.',
   'What does return do inside a function?',
   ARRAY['Sends a value back to the caller', 'Prints directly on the page', 'Repeats the function'], 0, 10, 5),
  ('javascript', 'dom-and-events', 'The DOM and browser events',
   'The DOM is the browser object model of a document. JavaScript can select elements and respond to events such as clicks, input, and form submission.',
   'DOM events connect user actions to application behavior and dynamic updates.',
   $code$const button = document.querySelector('#show-message');
button.addEventListener('click', () => {
  document.querySelector('#message').textContent = 'Hello!';
});$code$,
   'Select elements after they exist, listen for a specific event, and update textContent for plain text.',
   'Which method registers a click handler?',
   ARRAY['addEventListener', 'querySelectorAll only', 'setAttribute'], 0, 12, 6),
  ('javascript', 'forms-and-validation', 'Forms, events, and validation',
   'A form submit event fires for button submissions and Enter. Prevent the browser navigation when handling the form in JavaScript, then validate inputs and display useful feedback.',
   'Form handling helps users correct mistakes and provides a consistent experience across devices.',
   $code$form.addEventListener('submit', (event) => {
  event.preventDefault();
  const value = input.value.trim();
  if (!value) {
    message.textContent = 'Enter a value.';
    return;
  }
  message.textContent = `Saved: ${value}`;
});$code$,
   'Keep native HTML validation where possible, and show errors in text near the related field.',
   'What does preventDefault() do in a submit handler?',
   ARRAY['Stops the browser’s default form navigation', 'Deletes the input', 'Submits twice'], 0, 12, 7),
  ('javascript', 'async-fetch-errors', 'Fetch, asynchronous code, and errors',
   'fetch() makes an HTTP request and returns a Promise. Use await inside an async function, check response.ok, and handle failures with try/catch.',
   'Web applications often load data after the page appears. Handling loading and error states keeps users informed.',
   $code$async function loadCourses() {
  try {
    const response = await fetch('/api/courses');
    if (!response.ok) throw new Error('Request failed');
    return await response.json();
  } catch (error) {
    console.error(error);
  }
}$code$,
   'Show a loading state while waiting, check HTTP status, and provide a safe retry or error message when a request fails.',
   'Does fetch reject automatically for an HTTP 404 response?',
   ARRAY['No, check response.ok', 'Yes, every non-200 response rejects', 'Only when using CSS'], 0, 14, 8)
)
insert into public.lessons (
  track_id, slug, title, explanation, why_needed, code_example, how_used,
  quiz_question, quiz_options, quiz_answer, minutes, position, status
)
select t.id, c.slug, c.title, c.explanation, c.why_needed, c.code_example, c.how_used,
       c.quiz_question, c.quiz_options, c.quiz_answer, c.minutes, c.position, 'published'
from curriculum c
join public.tracks t on t.slug = c.track_slug
on conflict (track_id, slug) do update set
  title = excluded.title,
  explanation = excluded.explanation,
  why_needed = excluded.why_needed,
  code_example = excluded.code_example,
  how_used = excluded.how_used,
  quiz_question = excluded.quiz_question,
  quiz_options = excluded.quiz_options,
  quiz_answer = excluded.quiz_answer,
  minutes = excluded.minutes,
  position = excluded.position,
  status = excluded.status;

with practice(track_slug, lesson_slug, title, prompt, starter, language, check_data) as (
  values
  ('web-fundamentals', 'how-the-web-works', 'Trace a web request', 'Add an h1 explaining that a browser requests a page from a server.', '<!doctype html><html><body><!-- add an h1 --></body></html>', 'html', '{"kind":"html_contains","selector":"h1","text":"browser"}'),
  ('web-fundamentals', 'urls-and-http', 'Build a useful link', 'Add a link to /courses with the visible text Courses.', '<!doctype html><html><body><!-- add a link --></body></html>', 'html', '{"kind":"html_contains","selector":"a[href=\"/courses\"]","text":"Courses"}'),
  ('web-fundamentals', 'browser-devtools', 'Log a diagnostic', 'Log exactly: Request inspected', '// log a short diagnostic message', 'javascript', '{"kind":"js_output","expected":"Request inspected"}'),
  ('web-fundamentals', 'html-css-js-roles', 'Style a button', 'Add a CSS rule that makes buttons bold.', E'button {\n  /* add a declaration */\n}', 'css', '{"kind":"css_rule","selector":"button","property":"font-weight","value":"bold"}'),
  ('web-fundamentals', 'accessibility-basics', 'Label a field', 'Add a label associated with an email input.', E'<form>\n  <!-- add label and input -->\n</form>', 'html', '{"kind":"html_contains","selector":"label[for=\"email\"]","text":"Email"}'),
  ('web-fundamentals', 'responsive-web', 'Make an image fluid', 'Write a rule so images fit their container.', E'img {\n  /* add declarations */\n}', 'css', '{"kind":"css_rule","selector":"img","property":"max-width","value":"100%"}'),
  ('html-css', 'page-structure', 'Build a document skeleton', 'Add a main landmark with an h1 that says My first page.', E'<!doctype html>\n<html lang="en">\n<head><title>My first page</title></head>\n<body>\n  <!-- add main and h1 -->\n</body>\n</html>', 'html', '{"kind":"html_contains","selector":"main h1","text":"My first page"}'),
  ('html-css', 'text-links-media', 'Write an image description', 'Add an image with alt text describing a red bicycle.', '<img src="bike.jpg" alt="">', 'html', '{"kind":"html_contains","selector":"img[alt*=\"red bicycle\"]"}'),
  ('html-css', 'lists-and-navigation', 'Create a navigation list', 'Add a nav containing a list item with a link named Home.', '<!-- add a nav and list -->', 'html', '{"kind":"html_contains","selector":"nav li a","text":"Home"}'),
  ('html-css', 'forms-and-inputs', 'Add a required email field', 'Create an email input with an associated Email label and required.', E'<form>\n  <!-- add label and input -->\n</form>', 'html', '{"kind":"html_contains","selector":"input[type=\"email\"][required]"}'),
  ('html-css', 'css-rules-selectors', 'Style a notice', 'Set the .notice text color to green.', E'.notice {\n  /* add a declaration */\n}', 'css', '{"kind":"css_rule","selector":".notice","property":"color","value":"green"}'),
  ('html-css', 'cascade-specificity', 'Use a reusable class', 'Set .card padding to 1rem.', E'.card {\n  /* add a declaration */\n}', 'css', '{"kind":"css_rule","selector":".card","property":"padding","value":"1rem"}'),
  ('html-css', 'box-model', 'Choose border-box sizing', 'Set all elements to border-box sizing.', E'* {\n  /* add a declaration */\n}', 'css', '{"kind":"css_rule","selector":"*","property":"box-sizing","value":"border-box"}'),
  ('html-css', 'flexbox-grid', 'Lay out a card row', 'Use CSS Grid for the .cards container.', E'.cards {\n  /* add a declaration */\n}', 'css', '{"kind":"css_rule","selector":".cards","property":"display","value":"grid"}'),
  ('html-css', 'responsive-components', 'Create a two-column grid', 'Set .cards to two equal columns using CSS Grid.', E'.cards { display: grid; }', 'css', '{"kind":"css_rule","selector":".cards","property":"grid-template-columns","value":"repeat(2, 1fr)"}'),
  ('javascript', 'values-and-types', 'Print a template greeting', 'Use the name variable and log exactly: Hello, Ari', E'const name = "Ari";\n// log a greeting with name', 'javascript', '{"kind":"js_output","expected":"Hello, Ari"}'),
  ('javascript', 'operators-and-conditionals', 'Check a passing score', 'Use a conditional to print exactly: Passed when score is 80.', E'const score = 80;\n// add a conditional', 'javascript', '{"kind":"js_output","expected":"Passed"}'),
  ('javascript', 'arrays-and-objects', 'Transform a list', 'Use map to print the titles HTML and CSS on separate lines.', E'const courses = [{ title: "HTML" }, { title: "CSS" }];\n// use map and log each title', 'javascript', '{"kind":"js_output","expected":"HTML\nCSS"}'),
  ('javascript', 'loops-and-iteration', 'Greet every learner', 'Loop through names and print each name on its own line.', E'const names = ["Ari", "Sam"];\n// add a loop', 'javascript', '{"kind":"js_output","expected":"Ari\nSam"}'),
  ('javascript', 'functions-and-scope', 'Return a result', 'Write triple(n) so triple(4) logs 12.', E'function triple(n) {\n  // return the answer\n}\nconsole.log(triple(4));', 'javascript', '{"kind":"js_output","expected":"12"}'),
  ('javascript', 'dom-and-events', 'Respond to a click', 'Add a click listener to #show that changes #message text to Ready.', E'const button = document.querySelector("#show");\n// listen for a click', 'javascript', '{"kind":"code_contains","fragments":["addEventListener","textContent","Ready"]}'),
  ('javascript', 'forms-and-validation', 'Prevent empty submission', 'Write a submit handler that prevents default navigation and trims the input value.', E'form.addEventListener("submit", (event) => {\n  // handle submission\n});', 'javascript', '{"kind":"code_contains","fragments":["preventDefault","trim("]}'),
  ('javascript', 'async-fetch-errors', 'Handle an HTTP response', 'Write an async function that fetches /api/items and checks response.ok.', E'async function loadItems() {\n  // fetch and check the response\n}', 'javascript', '{"kind":"code_contains","fragments":["await fetch(","response.ok"]}')
)
insert into public.exercises (lesson_id, title, prompt_md, starter_code, language, position, is_project, practice_check)
select l.id, p.title, p.prompt, p.starter, p.language, 1, false, p.check_data::jsonb
from practice p
join public.tracks t on t.slug = p.track_slug
join public.lessons l on l.track_id = t.id and l.slug = p.lesson_slug
where not exists (
  select 1 from public.exercises e where e.lesson_id = l.id and e.title = p.title
);

with projects(track_slug, lesson_slug, title, prompt, starter, language) as (
  values
  ('web-fundamentals', 'browser-devtools', 'Project: Accessible profile card',
   'Build a small profile card using semantic HTML and CSS. Include a name heading, short biography, useful contact link, clear spacing, readable contrast, and a narrow-screen-friendly layout. This is a required mini-project.',
   E'<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><title>Profile card</title><style>\n/* Add your card styles here */\n</style></head>\n<body>\n  <main>\n    <!-- Build the profile card -->\n  </main>\n</body>\n</html>', 'html'),
  ('web-fundamentals', 'responsive-web', 'Project: Responsive information page',
   'Create a compact information page with a header, navigation, main content, and two related cards. Use semantic HTML, responsive CSS, and keyboard-visible focus.',
   E'<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><title>Information</title><style>\n/* Add responsive styles */\n</style></head>\n<body>\n  <!-- Add header, nav, main, and cards -->\n</body>\n</html>', 'html'),
  ('html-css', 'forms-and-inputs', 'Project: Contact card and form',
   'Build a polished contact card and a small contact form. Use a heading, descriptive text, associated labels, email input, required message field, submit button, and responsive CSS. This is a required mini-project.',
   E'<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><title>Contact</title><style>\n/* Style the contact card and form */\n</style></head>\n<body>\n  <main>\n    <!-- Add the card and accessible form -->\n  </main>\n</body>\n</html>', 'html'),
  ('html-css', 'responsive-components', 'Project: Responsive course cards',
   'Create three course cards with semantic headings and links. Use CSS Grid, consistent spacing, a mobile-first layout, and a breakpoint that changes the column count.',
   E'<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><title>Courses</title><style>\n/* Add card and responsive grid styles */\n</style></head>\n<body>\n  <main><h1>Courses</h1>\n    <section class="cards">\n      <!-- Add three course cards -->\n    </section>\n  </main>\n</body>\n</html>', 'html'),
  ('javascript', 'forms-and-validation', 'Project: Interactive task list',
   'Build a small task list with an accessible text input and submit button. JavaScript must add non-empty tasks, clear the input, and let a user mark a task complete. Keep the DOM updates safe and the code readable. This is a required mini-project.',
   E'const tasks = [];\nconst form = document.querySelector("#task-form");\nconst input = document.querySelector("#task-input");\nconst list = document.querySelector("#task-list");\n\n// Handle form submission and render tasks.', 'javascript'),
  ('javascript', 'async-fetch-errors', 'Project: Course finder',
   'Create a course finder interface. Use an array of course objects, a search input, a function that filters by title, and a DOM update that shows matching results and a helpful empty state.',
   E'const courses = [\n  { title: "HTML essentials" },\n  { title: "CSS layouts" },\n  { title: "JavaScript basics" }\n];\nconst search = document.querySelector("#search");\nconst results = document.querySelector("#results");\n\n// Filter and render matching courses.', 'javascript')
)
insert into public.exercises (lesson_id, title, prompt_md, starter_code, language, position, is_project, practice_check)
select l.id, p.title, p.prompt, p.starter, p.language, 2, true, '{}'::jsonb
from projects p
join public.tracks t on t.slug = p.track_slug
join public.lessons l on l.track_id = t.id and l.slug = p.lesson_slug
where not exists (
  select 1 from public.exercises e where e.lesson_id = l.id and e.title = p.title
);

notify pgrst, 'reload schema';

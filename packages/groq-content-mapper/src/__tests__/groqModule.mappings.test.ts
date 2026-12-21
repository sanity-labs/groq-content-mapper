import {type PositionEncoding} from 'ts-content-mapper'
import {expect, test} from 'vitest'

import {generateGroqModule} from '../groqModule.js'
import {schema} from './fuzz/fuzz.js'
import {transformResultToMarkdown} from './mappingMarkdown.js'

test.each<{content: string; name: string; positionEncoding?: PositionEncoding}>([
  {
    content: '*[_type == "post" && slug.current == $slug][0]{title, "author": author->name}\n',
    name: 'keys-and-params',
  },
  {
    content: `// Posts, with what each links to.
*[_type == "post" && role == $role] | order(_createdAt desc) [0...$limit] {
  _id,
  'heading': title,
  "caf\\u00e9": views,
  "links": {
    "author": author->{name},
    "kind": select(views > 100 => "popular", "quiet")
  },
  ...select(defined(tags) => {tags}, {"tags": []})
}
`,
    name: 'nested-keys',
  },
  {
    content:
      'fn post::card($post) = $post{title, "by": author->name};\n*[_type == "post"]{"card": post::card(@)}\n',
    name: 'keys-in-a-function-defined-in-the-file',
  },
  {
    content: '// \u{1F984} Every title\n*[_type == "post" && slug.current == $slug]{title}\n',
    name: 'utf-8-positions',
    positionEncoding: 'utf-8',
  },
  {content: '*[_type == "post"]{title, "n": nope(title)}\n', name: 'undefined-function'},
  {content: '*[_type == "post"]{title\n', name: 'syntax-error'},
])('maps the module to the file: $name', async ({content, name, positionEncoding}) => {
  const module = generateGroqModule({
    content,
    filename: '/project/query.groq',
    positionEncoding,
    root: '/project',
    schema,
  })
  await expect(
    transformResultToMarkdown(content, {...module, text: module.code}, positionEncoding),
  ).toMatchFileSnapshot(`__snapshots__/mappings/${name}.md`)
})

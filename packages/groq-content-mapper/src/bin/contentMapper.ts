// The command in package.json `typescript.contentMapper.exec`. TypeScript 7.1 starts it with
// stdio pipes, speaks the content mapper protocol over them, and closes stdin to stop it.
import {runContentMapper} from 'ts-content-mapper'

import {groqContentMapper} from '../contentMapper.js'

runContentMapper(groqContentMapper)

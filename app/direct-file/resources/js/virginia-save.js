// Save: the answers file.
//
// "Download your answers" on the summary writes the serialized Fact Graph, the same JSON the
// workspace's Scenario modal copies (factGraph.toJSON()), as a file. The file name comes from the
// locale through virginia-strings.js.
import { factGraph } from '../vendor/form-builder/flow-runtime/js/fg-fact-graph.js'
import { t } from './virginia-strings.js'

window.vaDownloadAnswers = function vaDownloadAnswers () {
  const blob = new Blob([factGraph.toJSON()], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = t('save.filename')
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

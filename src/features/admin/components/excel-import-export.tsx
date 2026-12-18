import { useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { FileDown, FileUp } from 'lucide-react'
import { useRef, useState } from 'react'

import { downloadBlob } from '../../../shared/api/download'
import { getApiErrorMessage } from '../../../shared/api/errors'
import { httpClient } from '../../../shared/api/http-client'
import { adminPath } from '../../../shared/api/paths'
import { Button } from '../../../shared/components/ui/button'
import { notify } from '../../../shared/lib/notify'
import { Can } from '../../auth/components/can'
import type { PermissionModuleKey } from '../../auth/lib/permission-catalog'

type Props = {
  /** API list path and query-key root, e.g. 'occupations' → /admin/occupations/export. */
  resource: string
  module: PermissionModuleKey
  /** Show only the export button, for lists that cannot be imported. */
  exportOnly?: boolean
  /** Narrow the export, e.g. { is_tutor: true } for tutors out of users. */
  exportParams?: Record<string, string | boolean>
  /** Downloaded file name without the extension; defaults to the resource. */
  fileName?: string
}

/** Export the list to .xlsx, or import an edited file back (rows with an id update, rows without create). */
export function ExcelImportExport({
  resource,
  module,
  exportOnly,
  exportParams,
  fileName = resource,
}: Props) {
  const queryClient = useQueryClient()
  const fileInput = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState<'export' | 'import' | null>(null)

  async function handleExport() {
    setBusy('export')
    try {
      const { data } = await httpClient.get<Blob>(adminPath(`/${resource}/export`), {
        responseType: 'blob',
        params: exportParams,
        timeout: 60000,
      })
      await downloadBlob(data, `${fileName}.xlsx`)
    } catch (error) {
      notify('error', { title: 'Unable to export', description: getApiErrorMessage(error) })
    } finally {
      setBusy(null)
    }
  }

  async function handleImport(file: File) {
    setBusy('import')
    try {
      const body = new FormData()
      body.append('file', file)
      const { data } = await httpClient.post<{ data: { created: number; updated: number } }>(
        adminPath(`/${resource}/import`),
        body,
        // Let the browser set the multipart boundary (override JSON default).
        { headers: { 'Content-Type': undefined as unknown as string }, timeout: 120000 },
      )
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: [resource] }),
        queryClient.invalidateQueries({ queryKey: ['lookups', resource] }),
      ])
      notify('success', {
        title: 'Import finished',
        description: `${data.data.created} added, ${data.data.updated} updated.`,
      })
    } catch (error) {
      const rows = axios.isAxiosError(error)
        ? (error.response?.data?.details?.rows as string[] | undefined)
        : undefined
      notify('error', {
        title: 'Import failed, nothing was saved',
        description: rows?.length
          ? rows.slice(0, 3).join('\n') + (rows.length > 3 ? `\n…and ${rows.length - 3} more` : '')
          : getApiErrorMessage(error),
      })
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <Button variant="secondary" size="sm" disabled={busy !== null} onClick={() => void handleExport()}>
        <FileDown className="size-4" />
        {busy === 'export' ? 'Exporting…' : 'Export Excel'}
      </Button>
      {exportOnly ? null : (
        <Can module={module} action="add">
          <Can module={module} action="change">
            <Button
              variant="secondary"
              size="sm"
              disabled={busy !== null}
              onClick={() => fileInput.current?.click()}
            >
              <FileUp className="size-4" />
              {busy === 'import' ? 'Importing…' : 'Import Excel'}
            </Button>
            <input
              ref={fileInput}
              type="file"
              accept=".xlsx"
              className="hidden"
              aria-label="Choose Excel file to import"
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (file) void handleImport(file)
              }}
            />
          </Can>
        </Can>
      )}
    </>
  )
}

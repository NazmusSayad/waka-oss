export const dimensions = [
  'project',
  'language',
  'branch',
  'category',
  'editor',
  'os',
  'machine',
] as const

export type Dimension = (typeof dimensions)[number]

export const dimensionLabels: Record<Dimension, string> = {
  project: 'Project',
  language: 'Language',
  branch: 'Branch',
  category: 'Category',
  editor: 'Editor',
  os: 'OS',
  machine: 'Machine',
}

export const parallelDimensions = ['project', 'branch', 'language'] as const

export type ParallelDimension = (typeof parallelDimensions)[number]

export const parallelNouns: Record<ParallelDimension, string> = {
  project: 'projects',
  branch: 'branches',
  language: 'languages',
}

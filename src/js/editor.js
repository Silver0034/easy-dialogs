;(function () {
	const { __ } = wp.i18n
	const { registerPlugin } = wp.plugins
	const { PluginDocumentSettingPanel } = wp.editor
	const {
		__experimentalUnitControl: UnitControl,
		TextControl,
		TextareaControl,
		ToggleControl
	} = wp.components
	const { useDispatch, useSelect } = wp.data
	const { createElement, Fragment } = wp.element

	const META_KEYS = {
		startDate: '_easy_dialog_start_date',
		endDate: '_easy_dialog_end_date',
		width: '_easy_dialog_width',
		frequency: '_easy_dialog_frequency',
		pageScope: '_easy_dialog_page_scope',
		pagePaths: '_easy_dialog_page_paths',
		excludePaths: '_easy_dialog_exclude_matching_paths',
		showCloseIcon: '_easy_dialog_show_close_icon',
		delaySeconds: '_easy_dialog_delay_seconds'
	}

	const widthUnits = [
		{ value: 'px', label: 'px' },
		{ value: '%', label: '%' },
		{ value: 'em', label: 'em' },
		{ value: 'rem', label: 'rem' },
		{ value: 'vw', label: 'vw' },
		{ value: 'vh', label: 'vh' }
	]

	const delayUnits = [{ value: 's', label: 's' }]

	function formatDelayValue(value) {
		const parsedValue = Number.parseInt(value, 10)

		return `${Number.isNaN(parsedValue) ? 0 : Math.max(0, parsedValue)}s`
	}

	function parseDelayValue(value) {
		if (typeof value !== 'string') {
			return 0
		}

		const parsedValue = Number.parseInt(value.replace(/s$/i, ''), 10)

		return Number.isNaN(parsedValue) ? 0 : Math.max(0, parsedValue)
	}

	function CardRadioGroup({ label, name, selected, options, onChange }) {
		return createElement(
			'fieldset',
			{
				className:
					'easy-dialogs-settings__card-radio components-base-control'
			},
			createElement(
				'legend',
				{ className: 'components-base-control__label' },
				label
			),
			createElement(
				'div',
				{ className: 'easy-dialogs-settings__card-radio-grid' },
				options.map((option) =>
					createElement(
						'label',
						{
							key: option.value,
							className:
								'easy-dialogs-settings__card-radio-option' +
								(selected === option.value
									? ' is-selected'
									: '')
						},
						createElement('input', {
							type: 'radio',
							name,
							value: option.value,
							checked: selected === option.value,
							onChange: () => onChange(option.value)
						}),
						createElement(
							'span',
							{
								className:
									'easy-dialogs-settings__card-radio-label'
							},
							option.label
						)
					)
				)
			)
		)
	}

	function EasyDialogsSettingsPanel() {
		const { meta = {}, postType } = useSelect((select) => {
			const editorStore = select('core/editor')

			return {
				meta: editorStore.getEditedPostAttribute('meta') || {},
				postType: editorStore.getCurrentPostType()
			}
		}, [])
		const { editPost } = useDispatch('core/editor')

		if (postType !== 'easy-dialog') {
			return null
		}

		const updateMeta = (key, value) => {
			editPost({
				meta: {
					...meta,
					[key]: value
				}
			})
		}

		return createElement(
			PluginDocumentSettingPanel,
			{
				name: 'easy-dialogs-settings',
				title: __('Easy Dialog Settings', 'easy-dialogs')
			},
			createElement(
				'p',
				null,
				__(
					'Screen readers announce the dialog title to visitors, so write it for them.',
					'easy-dialogs'
				)
			),
			createElement(TextControl, {
				label: __('Start Date', 'easy-dialogs'),
				type: 'date',
				value: meta[META_KEYS.startDate] || '',
				onChange: (value) => updateMeta(META_KEYS.startDate, value)
			}),
			createElement(TextControl, {
				label: __('End Date', 'easy-dialogs'),
				type: 'date',
				value: meta[META_KEYS.endDate] || '',
				onChange: (value) => updateMeta(META_KEYS.endDate, value)
			}),
			createElement(UnitControl, {
				label: __('Dialog Width', 'easy-dialogs'),
				units: widthUnits,
				value: meta[META_KEYS.width] || '',
				onChange: (value) => updateMeta(META_KEYS.width, value || ''),
				isResetValueOnUnitChange: true
			}),
			createElement(CardRadioGroup, {
				label: __('Display Frequency', 'easy-dialogs'),
				name: 'easy-dialog-frequency',
				selected: meta[META_KEYS.frequency] || 'always',
				options: [
					{
						label: __('Only Show Once', 'easy-dialogs'),
						value: 'once'
					},
					{
						label: __('Show Every Visit', 'easy-dialogs'),
						value: 'always'
					}
				],
				onChange: (value) => updateMeta(META_KEYS.frequency, value)
			}),
			createElement(CardRadioGroup, {
				label: __('Page Scope', 'easy-dialogs'),
				name: 'easy-dialog-page-scope',
				selected: meta[META_KEYS.pageScope] || 'all',
				options: [
					{
						label: __('Show On All Pages', 'easy-dialogs'),
						value: 'all'
					},
					{
						label: __('Show On Some Pages', 'easy-dialogs'),
						value: 'some'
					}
				],
				onChange: (value) => updateMeta(META_KEYS.pageScope, value)
			}),
			(meta[META_KEYS.pageScope] || 'all') === 'some'
				? createElement(TextareaControl, {
						className: 'easy-dialogs-settings__page-paths',
						label: __('Page Path Patterns', 'easy-dialogs'),
						help: __(
							'Enter one path per line. Use * as a wildcard. Examples: /about, /locations/*, /menu/*/dinner',
							'easy-dialogs'
						),
						rows: 6,
						value: meta[META_KEYS.pagePaths] || '',
						onChange: (value) =>
							updateMeta(META_KEYS.pagePaths, value)
					})
				: createElement(Fragment, null),
			(meta[META_KEYS.pageScope] || 'all') === 'some'
				? createElement(ToggleControl, {
						className: 'easy-dialogs-settings__exclude-paths',
						label: __('Hide On Matching Paths', 'easy-dialogs'),
						help: __(
							'When enabled, the dialog will be hidden on pages matching the patterns above.',
							'easy-dialogs'
						),
						checked: meta[META_KEYS.excludePaths] ?? false,
						onChange: (value) =>
							updateMeta(META_KEYS.excludePaths, value)
					})
				: createElement(Fragment, null),
			createElement(ToggleControl, {
				className: 'easy-dialogs-settings__toggle',
				label: __('Show Close Icon', 'easy-dialogs'),
				checked: meta[META_KEYS.showCloseIcon] ?? true,
				onChange: (value) => updateMeta(META_KEYS.showCloseIcon, value)
			}),
			createElement(UnitControl, {
				className: 'easy-dialogs-settings__delay',
				label: __('Delay Before Opening', 'easy-dialogs'),
				units: delayUnits,
				value: formatDelayValue(meta[META_KEYS.delaySeconds] ?? 0),
				min: 0,
				step: 1,
				isResetValueOnUnitChange: false,
				help: __(
					'Number of seconds to wait before opening the dialog.',
					'easy-dialogs'
				),
				onChange: (value) => {
					updateMeta(
						META_KEYS.delaySeconds,
						parseDelayValue(value || '0s')
					)
				}
			})
		)
	}

	wp.domReady(() => {
		registerPlugin('easy-dialogs-document-settings', {
			render: EasyDialogsSettingsPanel
		})
	})
})()

;(function () {
	const { __ } = wp.i18n
	const { registerPlugin } = wp.plugins
	const { PluginDocumentSettingPanel } = wp.editor
	const {
		__experimentalUnitControl: UnitControl,
		RadioControl,
		TextControl,
		TextareaControl,
		ToggleControl
	} = wp.components
	const { useEntityProp } = wp.coreData
	const { useSelect } = wp.data
	const { createElement, Fragment } = wp.element

	const META_KEYS = {
		startDate: '_easy_dialog_start_date',
		endDate: '_easy_dialog_end_date',
		width: '_easy_dialog_width',
		frequency: '_easy_dialog_frequency',
		pageScope: '_easy_dialog_page_scope',
		pagePaths: '_easy_dialog_page_paths',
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

	function EasyDialogsSettingsPanel() {
		const postType = useSelect(
			(select) => select('core/editor').getCurrentPostType(),
			[]
		)
		const [meta = {}, setMeta] = useEntityProp(
			'postType',
			postType || 'post',
			'meta'
		)

		if (postType !== 'easy-dialog') {
			return null
		}

		const updateMeta = (key, value) => {
			setMeta({
				...meta,
				[key]: value
			})
		}

		return createElement(
			PluginDocumentSettingPanel,
			{
				name: 'easy-dialogs-settings',
				title: __('Easy Dialog Settings', 'easy-dialogs')
			},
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
			createElement(RadioControl, {
				label: __('Display Frequency', 'easy-dialogs'),
				selected: meta[META_KEYS.frequency] || 'always',
				options: [
					{
						label: __('Only Show Once', 'easy-dialogs'),
						value: 'once'
					},
					{
						label: __('Show Every Page Visit', 'easy-dialogs'),
						value: 'always'
					}
				],
				onChange: (value) => updateMeta(META_KEYS.frequency, value)
			}),
			createElement(RadioControl, {
				label: __('Page Scope', 'easy-dialogs'),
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
			createElement(ToggleControl, {
				label: __('Show Close Icon', 'easy-dialogs'),
				checked: meta[META_KEYS.showCloseIcon] ?? true,
				onChange: (value) => updateMeta(META_KEYS.showCloseIcon, value)
			}),
			createElement(TextControl, {
				label: __('Delay Before Opening', 'easy-dialogs'),
				type: 'number',
				min: '0',
				step: '1',
				help: __(
					'Number of seconds to wait before opening the dialog.',
					'easy-dialogs'
				),
				value: String(meta[META_KEYS.delaySeconds] ?? 0),
				onChange: (value) => {
					const parsedValue = Number.parseInt(value, 10)

					updateMeta(
						META_KEYS.delaySeconds,
						Number.isNaN(parsedValue) ? 0 : Math.max(0, parsedValue)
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

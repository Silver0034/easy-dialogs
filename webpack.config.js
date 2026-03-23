const path = require('path')
const MiniCssExtractPlugin = require('mini-css-extract-plugin')
const CssMinimizerPlugin = require('css-minimizer-webpack-plugin')
const TerserPlugin = require('terser-webpack-plugin')
const DependencyExtractionWebpackPlugin = require('@wordpress/dependency-extraction-webpack-plugin')

module.exports = (env, argv) => {
	const isProduction = argv.mode === 'production'

	return {
		entry: {
			'easy-dialogs.min': [
				'./src/js/frontend.js',
				'./src/scss/frontend.scss'
			],
			'easy-dialogs-editor.min': [
				'./src/js/editor.js',
				'./src/scss/editor.scss'
			]
		},
		output: {
			filename: '[name].js',
			path: path.resolve(__dirname, 'dist'),
			clean: false
		},
		devtool: isProduction ? false : 'source-map',
		module: {
			rules: [
				{
					test: /\.js$/,
					exclude: /node_modules/,
					use: {
						loader: 'babel-loader',
						options: {
							presets: ['@wordpress/babel-preset-default']
						}
					}
				},
				{
					test: /\.(sa|sc|c)ss$/,
					use: [
						MiniCssExtractPlugin.loader,
						'css-loader',
						'sass-loader'
					]
				}
			]
		},
		optimization: {
			minimize: isProduction,
			minimizer: [new TerserPlugin(), new CssMinimizerPlugin()]
		},
		plugins: [
			new MiniCssExtractPlugin({
				filename: '[name].css'
			}),
			new DependencyExtractionWebpackPlugin()
		],
		resolve: {
			extensions: ['.js']
		}
	}
}

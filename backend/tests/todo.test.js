const { expect } = require('chai');

describe('Todo Application Tests', function () {

    it('should check whether two values are equal', function () {

        const expected = 'Learn Testing';
        const actual = 'Learn Testing';

        expect(actual).to.equal(expected);

    });

});
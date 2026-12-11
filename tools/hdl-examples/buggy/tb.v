// Self-checking testbench for the decade counter
`timescale 1ns/1ps
module decade_tb;
  reg        clk = 0, rst = 1;
  wire [3:0] digit;
  integer    prev = 0;

  decade dut (.clk(clk), .rst(rst), .digit(digit));

  always #5 clk = ~clk;

  initial begin
    #20 rst = 0;
    #250;                          // 25 clock cycles
    $finish;
  end

  // every value must be a decimal digit, and after 9
  // must come 0
  always @(negedge clk)
    if (!rst) begin
      if (digit > 9)
        $display("FAIL: digit = %0d", digit);
      else if (prev == 9 && digit != 0)
        $display("FAIL: 9 was not followed by 0");
      prev = digit;
    end
endmodule
